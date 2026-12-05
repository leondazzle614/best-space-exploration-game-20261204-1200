// Every tuning number, colour and planet in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. The star map lives in x 0..984; the right-hand panel (x 984..1280) holds
// the ship's fuel, survey list and discovery log.

export const FIELD = { width: 1280, height: 720 };
export const MAP = { x: 0, y: 46, width: 984, height: 674 };
export const PANEL = { x: 984, y: 0, width: 296, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Mission length in seconds. */
export const MISSION_SECONDS = 180;

export const SHIP = {
  radius: 11,
  turnSpeed: 3.4, // radians per second
  thrust: 260, // px/s^2
  maxSpeed: 430,
  damping: 0.12, // velocity lost per second (drift you can feel, but controllable)
  fuelBurn: 6, // fuel per second of thrust
  scanCost: 3, // fuel per scan
  scanRange: 78, // extra reach beyond a planet's radius
  dockRadius: 92, // refuel zone around Homestead Station
  dockSpeed: 70, // must be slower than this to refuel
  refuelRate: 25, // fuel per second while docked
};

export const FUEL_MAX = 100;

/** Home base: refuel here. */
export const STATION = { name: 'HOMESTEAD', x: 96, y: 360, radius: 26 };

/**
 * The survey targets. Further planets pay more: the route is the decision. Names,
 * resources and colours are invented for this game.
 */
export const PLANETS = [
  { name: 'KESTREL', x: 250, y: 150, radius: 34, color: '#e07840', ring: false, resource: 'Helium-3', value: 45 },
  { name: 'VIREO', x: 420, y: 300, radius: 26, color: '#7fb069', ring: false, resource: 'Water ice', value: 60 },
  { name: 'TESSELL', x: 600, y: 130, radius: 42, color: '#c9a227', ring: true, resource: 'Titanium', value: 90 },
  { name: 'ONDINE', x: 760, y: 330, radius: 30, color: '#4fa8c9', ring: false, resource: 'Xenon gas', value: 85 },
  { name: 'BRACKEN', x: 520, y: 520, radius: 38, color: '#a06cd5', ring: false, resource: 'Palladium', value: 110 },
  { name: 'SABLE', x: 850, y: 560, radius: 24, color: '#8d99ae', ring: false, resource: 'Organics', value: 95 },
  { name: 'HALCYON', x: 920, y: 130, radius: 20, color: '#e85d75', ring: true, resource: 'Antimatter', value: 150 },
];

export const SURVEY_BONUS = 50;

/** Drifting rocks: a hit costs fuel and bounces the ship. */
export const ASTEROIDS = [
  { x: 330, y: 430, radius: 16, vx: 14, vy: -9 },
  { x: 700, y: 220, radius: 20, vx: -11, vy: 12 },
  { x: 620, y: 620, radius: 13, vx: 9, vy: -14 },
  { x: 180, y: 560, radius: 18, vx: -13, vy: -7 },
  { x: 830, y: 430, radius: 15, vx: 12, vy: 10 },
];
export const ASTEROID_HIT_FUEL = 10;

export const PALETTE = {
  backdrop: '#05070f',
  panel: '#0d1220',
  panelLine: '#232c44',
  star: '#ffffff',
  text: '#eef1f5',
  muted: '#9aa5bd',
  accent: '#f2c94c',
  fuel: '#4fc3f7',
  fuelLow: '#e5534b',
  ship: '#e8ecf4',
  flame: '#ff9f43',
  station: '#4fc3f7',
  waypoint: '#f2c94c',
  logNew: '#8ce99a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best credits total is kept between visits (this browser only). */
export const BEST_KEY = 'starfarer-deep-survey.best';
