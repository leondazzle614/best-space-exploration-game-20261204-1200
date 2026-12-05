// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The map fills the left; the right panel always shows fuel, the survey list and
// the discovery log, so every screenshot holds the whole game at a glance.
import { FIELD, FONT, MAP, PALETTE, PANEL, SHIP, STATION } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOP_BAR = 46;
const STARS = 150;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let ratio = 1;
  const creditsLabel = cachedLabel('CREDITS ');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Credits ');
  const surveyLabel = cachedLabel('SURVEY ');

  // Fixed starfield and nebulae, drawn from a seeded random so every run looks the same.
  const starRandom = createRandom(20261204);
  const stars = [];
  for (let index = 0; index < STARS; index += 1) {
    stars.push({
      x: starRandom() * MAP.width,
      y: TOP_BAR + starRandom() * (MAP.height - TOP_BAR),
      size: 0.6 + starRandom() * 1.6,
      phase: starRandom() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 200, y: 200, radius: 190, color: 'rgba(79, 140, 201, 0.10)' },
    { x: 780, y: 480, radius: 220, color: 'rgba(160, 108, 213, 0.09)' },
    { x: 560, y: 620, radius: 160, color: 'rgba(224, 120, 64, 0.08)' },
    { x: 880, y: 160, radius: 150, color: 'rgba(127, 176, 105, 0.08)' },
  ];

  function resize() {
    ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function clockText(clock) {
    const total = Math.max(0, Math.ceil(clock));
    return `T-${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }

  function drawStars(elapsed) {
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + star.phase);
      context.globalAlpha = twinkle;
      context.fillStyle = PALETTE.star;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
    for (const nebula of nebulae) {
      const gradient = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = gradient;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
  }

  function drawPlanet(planet) {
    const gradient = context.createRadialGradient(
      planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
      planet.x, planet.y, planet.radius,
    );
    gradient.addColorStop(0, planet.color);
    gradient.addColorStop(1, '#0a0d18');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    context.fill();
    if (planet.ring) {
      context.strokeStyle = 'rgba(238, 241, 245, 0.55)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(planet.x, planet.y, planet.radius * 1.6, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
      context.stroke();
    }
    if (planet.scanned) {
      context.strokeStyle = PALETTE.logNew;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(planet.x, planet.y, planet.radius + 6, 0, Math.PI * 2);
      context.stroke();
    }
    text(planet.name, planet.x, planet.y - planet.radius - 8, 13, planet.scanned ? PALETTE.logNew : PALETTE.text, 'center');
  }

  function drawStation(state) {
    const blink = 0.5 + 0.5 * Math.sin(state.elapsed * 3);
    context.strokeStyle = PALETTE.station;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(STATION.x - STATION.radius - 8, STATION.y);
    context.lineTo(STATION.x + STATION.radius + 8, STATION.y);
    context.moveTo(STATION.x, STATION.y - STATION.radius - 8);
    context.lineTo(STATION.x, STATION.y + STATION.radius + 8);
    context.stroke();
    context.globalAlpha = 0.4 + 0.6 * blink;
    context.fillStyle = PALETTE.station;
    context.beginPath();
    context.arc(STATION.x, STATION.y, 4, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    text('HOMESTEAD · REFUEL', STATION.x, STATION.y + STATION.radius + 16, 12, PALETTE.muted, 'center');
  }

  function drawAsteroid(rock) {
    context.fillStyle = '#6b6257';
    context.beginPath();
    for (let index = 0; index < 7; index += 1) {
      const angle = (index / 7) * Math.PI * 2 + rock.spin;
      const radius = rock.radius * (0.8 + 0.25 * Math.sin(index * 2.7 + rock.spin));
      const x = rock.x + Math.cos(angle) * radius;
      const y = rock.y + Math.sin(angle) * radius;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
  }

  function drawShip(state) {
    const ship = state.ship;
    const nose = SHIP.radius + 8;
    const back = SHIP.radius;
    const half = SHIP.radius * 0.62;
    const cos = Math.cos(ship.angle);
    const sin = Math.sin(ship.angle);
    const px = (x, y) => [ship.x + x * cos - y * sin, ship.y + x * sin + y * cos];
    // Thrust flame, flickering.
    if (ship.thrusting) {
      const flicker = 0.8 + 0.2 * Math.sin(state.elapsed * 31);
      const [fx, fy] = px(-back - 14 * flicker, 0);
      const [f1x, f1y] = px(-back + 2, -half * 0.55);
      const [f2x, f2y] = px(-back + 2, half * 0.55);
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(f1x, f1y);
      context.lineTo(fx, fy);
      context.lineTo(f2x, f2y);
      context.closePath();
      context.fill();
    }
    // Hull: a triangle with fins, blinking briefly after a rock strike.
    if (ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1) {
      const [nx, ny] = px(nose, 0);
      const [b1x, b1y] = px(-back, -half);
      const [b2x, b2y] = px(-back, half);
      const [ix, iy] = px(-back * 0.4, 0);
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(nx, ny);
      context.lineTo(b1x, b1y);
      context.lineTo(ix, iy);
      context.lineTo(b2x, b2y);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.accent;
      context.beginPath();
      context.arc(ship.x, ship.y, 2.5, 0, Math.PI * 2);
      context.fill();
    }
    // Waypoint: a dotted line and marker where the player clicked.
    if (state.waypoint) {
      context.strokeStyle = PALETTE.waypoint;
      context.lineWidth = 1;
      context.setLineDash([4, 6]);
      context.beginPath();
      context.moveTo(ship.x, ship.y);
      context.lineTo(state.waypoint.x, state.waypoint.y);
      context.stroke();
      context.setLineDash([]);
      context.beginPath();
      context.arc(state.waypoint.x, state.waypoint.y, 9, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(state.waypoint.x - 13, state.waypoint.y);
      context.lineTo(state.waypoint.x + 13, state.waypoint.y);
      context.moveTo(state.waypoint.x, state.waypoint.y - 13);
      context.lineTo(state.waypoint.x, state.waypoint.y + 13);
      context.stroke();
    }
    // Scan pulse around the planet just surveyed.
    if (state.scanPulse > 0 && state.scanPlanet) {
      const planet = state.scanPlanet;
      const radius = planet.radius + (1 - state.scanPulse) * 70;
      context.globalAlpha = state.scanPulse;
      context.strokeStyle = PALETTE.logNew;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(planet.x, planet.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
  }

  function drawTopBar(state) {
    context.fillStyle = 'rgba(5, 7, 15, 0.92)';
    context.fillRect(0, 0, FIELD.width, TOP_BAR);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(0, TOP_BAR, FIELD.width, 1);
    text('STARFARER · DEEP SURVEY', 16, 30, 20, PALETTE.text, 'left');
    const lowClock = state.clock <= 30 && !state.over;
    text(clockText(state.clock), MAP.width / 2, 31, 24, lowClock ? PALETTE.fuelLow : PALETTE.text, 'center');
    // Credits sit at the map's right edge: the log panel covers the field's right side.
    text(creditsLabel(state.credits), MAP.width - 16, 31, 24, PALETTE.accent, 'right');
    if (state.ship.fuel < 25 && !state.over) {
      const blink = Math.floor(state.elapsed * 2) % 2 === 0;
      if (blink) text('LOW FUEL — DOCK AT HOMESTEAD', MAP.width / 2, 66, 15, PALETTE.fuelLow, 'center');
    }
  }

  function drawPanel(state, best) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(PANEL.x, 0, PANEL.width, PANEL.height);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(PANEL.x, 0, 1, PANEL.height);
    const x = PANEL.x + 16;
    text("SHIP'S LOG", x, 30, 18, PALETTE.text, 'left');
    // The resource figure, big and always visible in the panel too.
    text(creditsLabel(state.credits), x, 60, 26, PALETTE.accent, 'left');
    // Fuel gauge.
    text('FUEL', x, 92, 14, PALETTE.muted, 'left');
    const fuelWidth = PANEL.width - 32;
    const fuelFrac = state.ship.fuel / 100;
    context.fillStyle = '#1a2233';
    context.fillRect(x, 100, fuelWidth, 14);
    context.fillStyle = state.ship.fuel < 25 ? PALETTE.fuelLow : PALETTE.fuel;
    context.fillRect(x, 100, fuelWidth * fuelFrac, 14);
    text(`${Math.round(state.ship.fuel)}%${state.ship.docked ? ' · REFUELLING' : ''}`, x + fuelWidth, 92, 14, PALETTE.muted, 'right');
    // Survey checklist.
    text(surveyLabel(`${state.scanned}/7 PLANETS`), x, 152, 16, PALETTE.text, 'left');
    let y = 176;
    for (const planet of state.planets) {
      const mark = planet.scanned ? '✓' : '○';
      const color = planet.scanned ? PALETTE.logNew : PALETTE.muted;
      text(`${mark} ${planet.name}`, x, y, 15, color, 'left');
      text(planet.scanned ? `+${planet.value}cr` : planet.resource, x + fuelWidth, y, 14, color, 'right');
      y += 22;
    }
    // Discovery log.
    const logTop = y + 14;
    text('DISCOVERIES', x, logTop, 16, PALETTE.text, 'left');
    const entries = state.log.slice(-9);
    if (entries.length === 0) {
      text('No discoveries yet.', x, logTop + 26, 14, PALETTE.muted, 'left');
      text('Fly to a planet, press E to scan.', x, logTop + 48, 14, PALETTE.muted, 'left');
    } else {
      let lineY = logTop + 26;
      for (let index = 0; index < entries.length; index += 1) {
        const newest = index === entries.length - 1;
        text(entries[index], x, lineY, 14, newest ? PALETTE.logNew : PALETTE.text, 'left');
        lineY += 20;
      }
    }
    text(bestLabel(best), x, FIELD.height - 16, 14, PALETTE.muted, 'left');
  }

  function drawBanner(title, lines, prompt) {
    const width = 640;
    const height = 120 + lines.length * 30 + 62;
    const x = (MAP.width - width) / 2;
    const y = (FIELD.height - height) / 2 + 10;
    context.fillStyle = 'rgba(13, 18, 32, 0.90)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    text(title, MAP.width / 2, y + 62, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], MAP.width / 2, y + 108 + index * 30, 18, PALETTE.muted, 'center');
    }
    text(prompt, MAP.width / 2, y + height - 26, 20, PALETTE.accent, 'center');
  }

  function drawMap(state) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, MAP.width, FIELD.height);
    drawStars(state.elapsed);
    for (const planet of state.planets) drawPlanet(planet);
    drawStation(state);
    for (const rock of state.asteroids) drawAsteroid(rock);
    drawShip(state);
    // Scan hint over the nearest planet in reach.
    const target = state.nearestScannable;
    if (target) {
      text('E — SCAN', target.x, target.y + target.radius + 26, 14, PALETTE.accent, 'center');
    }
  }

  /** Paint one frame: the map, the top bar and the log panel, then the screen's banner. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawMap(state);
    drawTopBar(state);
    drawPanel(state, best);
    if (screen === SCREEN_TITLE) {
      drawBanner('STARFARER', [
        'DEEP SURVEY — chart 7 planets in 3 minutes',
        'Turn ← → · Thrust ↑ · Scan E · Click sets a waypoint',
        'Fuel burns when you thrust. Dock at Homestead to refuel.',
      ], 'Press Enter or click to launch');
    } else if (screen === SCREEN_PAUSED) {
      drawBanner('PAUSED', ['The planets will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const title = state.complete ? 'SURVEY COMPLETE' : state.stranded ? 'STRANDED' : 'TIME UP';
      drawBanner(title, [
        `${finalLabel(state.credits)} · ${state.scanned}/7 planets surveyed`,
        bestLabel(best),
      ], 'Press Enter to fly again');
    }
  }

  /** Convert a click in CSS pixels to playfield coordinates. */
  function toField(clientX, clientY) {
    return {
      x: (clientX * ratio - view.x) / view.scale,
      y: (clientY * ratio - view.y) / view.scale,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
