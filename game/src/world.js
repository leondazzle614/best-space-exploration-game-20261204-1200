// The game's rules and state, with no drawing and no browser in it: the ship's thrust and
// drift, fuel, the planets and their scans, the discovery log, asteroids, the mission
// clock and the end of the mission. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens
// or sound. Nothing here allocates after createWorld returns.
import { ASTEROID_HIT_FUEL, ASTEROIDS, FUEL_MAX, MAP, MISSION_SECONDS, PLANETS, SHIP, STATION, SURVEY_BONUS } from './config.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_COMPLETE = 8;

function clampSpeed(vx, vy, max) {
  const speed = Math.hypot(vx, vy);
  if (speed <= max) return [vx, vy];
  return [vx * (max / speed), vy * (max / speed)];
}

function angleDiff(target, current) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createWorld(random) {
  const ship = { x: 0, y: 0, angle: 0, vx: 0, vy: 0, fuel: FUEL_MAX, invulnerable: 0, thrusting: false, docked: false };
  const planets = PLANETS.map((p) => ({ ...p, scanned: false }));
  const asteroids = ASTEROIDS.map((a) => ({ ...a, spin: random() * Math.PI * 2 }));
  const log = [];
  const state = {
    ship, planets, asteroids, log,
    credits: 0, clock: MISSION_SECONDS, elapsed: 0,
    scanned: 0, over: false, complete: false, stranded: false,
    waypoint: null, scanPulse: 0, scanPlanet: null,
  };

  function reset() {
    ship.x = STATION.x + 52;
    ship.y = STATION.y;
    ship.angle = Math.atan2(PLANETS[0].y - ship.y, PLANETS[0].x - ship.x);
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = FUEL_MAX;
    ship.invulnerable = 0;
    ship.thrusting = false;
    ship.docked = false;
    for (const planet of planets) planet.scanned = false;
    for (let index = 0; index < asteroids.length; index += 1) {
      asteroids[index].x = ASTEROIDS[index].x;
      asteroids[index].y = ASTEROIDS[index].y;
    }
    log.length = 0;
    state.credits = 0;
    state.clock = MISSION_SECONDS;
    state.elapsed = 0;
    state.scanned = 0;
    state.over = false;
    state.complete = false;
    state.stranded = false;
    state.waypoint = null;
    state.scanPulse = 0;
    state.scanPlanet = null;
    state.nearestScannable = null;
  }

  function clockText() {
    const total = Math.max(0, Math.ceil(state.clock));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `T-${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  function addLog(text) {
    log.push(`${clockText()} ${text}`);
    if (log.length > 40) log.shift();
  }

  function nearestScannable() {
    let best = null;
    let bestDist = Infinity;
    for (const planet of planets) {
      if (planet.scanned) continue;
      const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
      if (dist < bestDist) {
        bestDist = dist;
        best = planet;
      }
    }
    return best === null || bestDist > SHIP.scanRange ? null : best;
  }

  function scan() {
    const planet = nearestScannable();
    if (planet === null || ship.fuel < SHIP.scanCost) return 0;
    planet.scanned = true;
    ship.fuel -= SHIP.scanCost;
    state.credits += planet.value;
    state.scanned += 1;
    state.scanPulse = 1;
    state.scanPlanet = planet;
    addLog(`${planet.name} · ${planet.resource} +${planet.value}cr`);
    if (state.scanned === planets.length) {
      state.credits += SURVEY_BONUS;
      state.complete = true;
      state.over = true;
      addLog(`SURVEY COMPLETE +${SURVEY_BONUS}cr`);
      return EVENT_SCAN | EVENT_COMPLETE;
    }
    return EVENT_SCAN;
  }

  /** Drift the asteroids only: the title screen's backdrop. */
  function ambient(dt) {
    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (rock.x < -30) rock.x = MAP.width + 30;
      if (rock.x > MAP.width + 30) rock.x = -30;
      if (rock.y < MAP.y - 30) rock.y = MAP.y + MAP.height + 30;
      if (rock.y > MAP.y + MAP.height + 30) rock.y = MAP.y - 30;
    }
    state.elapsed += dt;
  }

  /**
   * One fixed step. `turn` is -1, 0 or 1; `thrust` and `scanNow` are booleans.
   * With `shotMode` set the mission clock does not run (screenshot staging only).
   */
  function step(dt, turn, thrust, scanNow, shotMode) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    // The clock always runs (the log timestamps read it); in shot mode it never
    // ends the mission — staging freezes the end, not the time.
    state.clock -= dt;
    if (!shotMode && state.clock <= 0) {
      state.clock = 0;
      state.over = true;
      return EVENT_OVER;
    }
    if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 1.4);
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    ship.angle += turn * SHIP.turnSpeed * dt;
    ship.thrusting = false;
    if (thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
    }
    const damp = Math.exp(-SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    [ship.vx, ship.vy] = clampSpeed(ship.vx, ship.vy, SHIP.maxSpeed);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The charted map has edges: bounce off them, slowly.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > MAP.width - SHIP.radius) { ship.x = MAP.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < MAP.y + SHIP.radius) { ship.y = MAP.y + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > MAP.y + MAP.height - SHIP.radius) { ship.y = MAP.y + MAP.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (rock.x < -30) rock.x = MAP.width + 30;
      if (rock.x > MAP.width + 30) rock.x = -30;
      if (rock.y < MAP.y - 30) rock.y = MAP.y + MAP.height + 30;
      if (rock.y > MAP.y + MAP.height + 30) rock.y = MAP.y - 30;
      const dist = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (dist < rock.radius + SHIP.radius && ship.invulnerable === 0) {
        ship.fuel = Math.max(0, ship.fuel - ASTEROID_HIT_FUEL);
        ship.invulnerable = 1;
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 160;
        ship.vy += Math.sin(push) * 160;
        addLog(`ROCK STRIKE −${ASTEROID_HIT_FUEL} fuel`);
        events |= EVENT_HIT;
      }
    }

    // Docked at Homestead: slow enough and close enough refuels the ship.
    const stationDist = Math.hypot(STATION.x - ship.x, STATION.y - ship.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    ship.docked = stationDist < SHIP.dockRadius && speed < SHIP.dockSpeed;
    if (ship.docked) ship.fuel = Math.min(FUEL_MAX, ship.fuel + SHIP.refuelRate * dt);

    if (scanNow) events |= scan();
    state.nearestScannable = nearestScannable();

    // Out of fuel, adrift and far from home: the mission ends stranded.
    if (ship.fuel <= 0 && speed < 10 && stationDist > SHIP.dockRadius) {
      state.stranded = true;
      state.over = true;
      addLog('STRANDED — out of fuel');
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, ambient, scan, nearestScannable, clockText, angleDiff };
}
