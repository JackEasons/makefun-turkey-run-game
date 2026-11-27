// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scroll that count as one metre of escape. */
export const PX_PER_METRE = 40;

export const TURKEY = {
  x: 260,
  width: 62,
  height: 78,
  duckHeight: 44,
  /** Upward speed of a flap-jump, in px/s. */
  jumpSpeed: 1080,
  /** A second flap in the air is weaker, so a double-flap clears tall fences. */
  doubleFlapSpeed: 880,
  gravity: 2600,
  /** Seconds of mercy after a hit, during which nothing can hurt the turkey. */
  invulnerable: 1.8,
  /** How long a slide (duck) lasts once started, in seconds. */
  slideTime: 0.55,
};

export const LIVES = 3;

/** The farmer's gap: 100 is far behind, 0 is caught. Drains over time and on hits. */
export const FARMER = {
  startGap: 75,
  drainPerSecond: 0.6,
  hitCost: 18,
  cornGain: 2.5,
  pieGain: 5,
  featherGain: 6,
  /** Gap regained for every clean 10 seconds of running. */
  cleanBonus: 4,
};

/** The three escapes: barnyard, forest, kitchen. Distance is in metres. */
export const STAGES = [
  {
    name: 'Barnyard',
    subtitle: 'Dawn on the farm — the farmer is up',
    endMetres: 1500,
    speed: 300,
    skyTop: '#f7b267',
    skyBottom: '#f4845f',
    hillFar: '#c97b4a',
    hillNear: '#a85f36',
    ground: '#7d4a26',
    grass: '#5d8a3c',
  },
  {
    name: 'Forest',
    subtitle: 'Into the woods — lose him in the trees',
    endMetres: 3300,
    speed: 360,
    skyTop: '#8fb573',
    skyBottom: '#e8b64c',
    hillFar: '#4f7a45',
    hillNear: '#3a5f33',
    ground: '#4a3520',
    grass: '#3f7031',
  },
  {
    name: 'Kitchen',
    subtitle: 'Thanksgiving morning — past the oven, out the door',
    endMetres: 5000,
    speed: 420,
    skyTop: '#e8975a',
    skyBottom: '#7a4a5e',
    hillFar: '#8a5a44',
    hillNear: '#6e4438',
    ground: '#5c3a28',
    grass: '#8a5a3a',
  },
];

/** Obstacle kinds. `duck` means the turkey must slide under it; the rest are jumped. */
export const OBSTACLE = {
  fence: { width: 46, height: 78, duck: false, points: 5 },
  hay: { width: 78, height: 58, duck: false, points: 5 },
  log: { width: 80, height: 46, duck: false, points: 5 },
  dog: { width: 76, height: 56, duck: false, points: 10 },
  branch: { width: 70, height: 999, duck: true, points: 10 },
  knife: { width: 34, height: 64, duck: false, falling: true, points: 10 },
  oven: { width: 110, height: 96, duck: false, points: 10 },
  blade: { width: 60, height: 999, duck: true, points: 10 },
};

/** Which obstacles each stage throws at the turkey. */
export const STAGE_OBSTACLES = [
  ['fence', 'hay', 'dog', 'branch'],
  ['log', 'branch', 'dog', 'fence', 'knife'],
  ['oven', 'blade', 'knife', 'fence', 'dog'],
];

export const COLLECTIBLE = {
  corn: { size: 26, points: 10 },
  pie: { size: 30, points: 25 },
  feather: { size: 30, points: 50 },
  gravy: { size: 34, points: 0 },
  decoy: { size: 34, points: 0 },
};

/** Seconds of grace the gravy boat buys (the farmer slips and falls behind). */
export const GRAVY_SECONDS = 5;
/** How far the decoy pushes the farmer back. */
export const DECOY_GAP = 25;

/** Points for finishing a stage, and for escaping at the end. */
export const STAGE_BONUS = 200;
export const ESCAPE_BONUS = 500;

/** How far ahead of the turkey things spawn, and the gap between spawn events. */
export const SPAWN = {
  aheadX: 1320,
  // Wide enough that one pattern (up to ~430 px) never overlaps the next:
  // a turkey that jumps one obstacle must land before the next arrives.
  minGapPx: 520,
  maxGapPx: 720,
};

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyLight: '#a9713f',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f32'],
  head: '#e8d9c0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  eye: '#1b1b1b',
  farmerShirt: '#4a6fa5',
  farmerHat: '#8a6d3b',
  farmerSkin: '#e8b88a',
  knife: '#d7dce3',
  knifeHandle: '#3a2a1a',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  pie: '#c96f4a',
  feather: '#f2e6c9',
  gravy: '#e8dcc0',
  panel: '#2a1f16',
  panelEdge: '#e8a33c',
  text: '#fff7e8',
  muted: '#d8c9b0',
  heart: '#e5534b',
  danger: '#e5534b',
  good: '#7bc96f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
