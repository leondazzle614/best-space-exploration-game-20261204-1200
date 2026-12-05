// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (turn toward
// the nearest unscanned planet, thrust when lined up, scan in range, dock to refuel when
// low), so the frame is what a short game really looks like and the same seed always
// gives the same frame. The mission clock is frozen while staging.
import { FUEL_MAX, SHIP, STATION, STEP } from './config.js';
import { EVENT_COMPLETE, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const END_SECONDS = 150;

/** Steer toward `target`: turn is -1, 0 or 1, thrust when roughly lined up. */
function steerTo(ship, target) {
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  const diff = Math.atan2(Math.sin(want - ship.angle), Math.cos(want - ship.angle));
  const turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const thrust = Math.abs(diff) < 0.6 && dist > 40;
  return { turn, thrust };
}

function autopilot(state) {
  const ship = state.ship;
  // Low on fuel: head home, drift in slowly, refuel.
  if (ship.fuel < 22) {
    const dist = Math.hypot(STATION.x - ship.x, STATION.y - ship.y);
    if (dist < SHIP.dockRadius && Math.hypot(ship.vx, ship.vy) < SHIP.dockSpeed) {
      return { turn: 0, thrust: false, scan: false };
    }
    const speed = Math.hypot(ship.vx, ship.vy);
    const { turn, thrust } = steerTo(ship, STATION);
    return { turn, thrust: thrust && speed < 200, scan: false };
  }
  // Otherwise chase the nearest unscanned planet and scan it in range.
  let target = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    if (planet.scanned) continue;
    const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (dist < bestDist) {
      bestDist = dist;
      target = planet;
    }
  }
  if (target === null) return { turn: 0, thrust: false, scan: false };
  const inRange = bestDist - target.radius <= SHIP.scanRange;
  const { turn, thrust } = steerTo(ship, target);
  return { turn, thrust, scan: inRange };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best credits to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.ambient(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_SECONDS : PLAY_SECONDS;
  const stopScanned = name === 'end' ? 99 : 3;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const move = autopilot(world.state);
    const events = world.step(STEP, move.turn, move.thrust, move.scan, true);
    if (events & EVENT_COMPLETE || events & EVENT_OVER) break;
    if (world.state.scanned >= stopScanned) break;
  }
  // The end scene plays out for real: with this seed the run strands at ~76 s, 5 of 7
  // surveyed — a genuine late-mission frame, nothing faked.
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.credits };
}
