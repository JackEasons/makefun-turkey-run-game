// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world, steered by a simple autopilot
// (jump the fences and logs, slide under the branches and blades, chase the
// corn), so the frame is what a real run looks like and the same seed always
// gives the same frame.
import { FIELD, STEP, TURKEY, OBSTACLE } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 20;
const END_LIMIT_SECONDS = 600;

/**
 * What the autopilot does this step: flap when a jumpable obstacle is close
 * enough to clear, duck when a hanging one is close, nothing otherwise.
 * `horizon` is how far ahead it looks: a short horizon gets caught out,
 * which is what the end scene wants.
 */
// How far out the jump starts, by obstacle: a wide obstacle needs a LATER
// jump (the turkey must still be high when it clears the far edge), a narrow
// one an earlier one. A good pilot uses these; a hurried one jumps 60 px
// too early and lands on the obstacle.
const JUMP_AT = { fence: 95, hay: 70, log: 70, dog: 70, oven: 100, knife: 100 };

function autopilot(state, horizon) {
  const p = state.player;
  const duckAt = 150 + horizon * 120;
  let nearest = null;
  let nearestX = Infinity;
  for (const e of state.entities) {
    if (e.type !== 'obstacle') continue;
    // An obstacle counts until its far edge has passed the turkey's front.
    if (e.x + e.w < p.x + 6) continue;
    if (e.x < nearestX) {
      nearestX = e.x;
      nearest = e;
    }
  }
  if (!nearest) return { flap: false, duck: false, pace: 0 };
  const gap = nearest.x - (p.x + TURKEY.width);
  if (OBSTACLE[nearest.kind].duck) {
    if (gap < duckAt && p.onGround) return { flap: false, duck: true, pace: 0 };
    return { flap: false, duck: false, pace: 0 };
  }
  if (nearest.kind === 'knife') {
    // A falling knife is only a threat once it is near the ground: run under
    // it while it is high, jump it once it has landed.
    if (nearest.y > FIELD.groundY - 200 && gap < 110 && p.onGround) {
      return { flap: true, duck: false, pace: 0 };
    }
    return { flap: false, duck: false, pace: 0 };
  }
  // A good pilot jumps at the per-kind distance; a hurried one jumps 60 px
  // too early and lands on the obstacle. No second flap: one strong jump
  // clears everything, and a second flap would carry the turkey into the
  // branch that follows a jump.
  const jumpAt = (JUMP_AT[nearest.kind] ?? 95) + (horizon > 0.5 ? 0 : 60);
  if (gap < jumpAt && p.onGround) return { flap: true, duck: false, pace: 0 };
  return { flap: false, duck: false, pace: 0 };
}

/** Play the world forward for up to `limit` seconds, or until it ends. */
function playTo(world, limit, horizon) {
  const steps = Math.floor(limit / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, horizon), false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
/** The screen a finished (or still running) staged run shows. */
function shotScreen(world) {
  if (!world.state.over) return SCREEN_PLAY;
  return world.state.won ? SCREEN_WIN : SCREEN_OVER;
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playTo(world, PLAY_SECONDS, 0.7);
    return { screen: shotScreen(world), best: world.state.score };
  }
  if (name === 'kitchen') {
    // Jump straight to the kitchen stage, then run a little further, so the
    // frame shows the oven, the blades and the farmer hard on the turkey's tail.
    world.skipToStage(2);
    playTo(world, KITCHEN_SECONDS, 0.7);
    return { screen: shotScreen(world), best: world.state.score };
  }
  if (name === 'end') {
    // A hurried pilot with a short horizon: it is caught out once the pace
    // rises, as a hurried player is.
    playTo(world, END_LIMIT_SECONDS, 0.2);
    return { screen: shotScreen(world), best: world.state.score };
  }
  // The title scene: the turkey runs in the attract demo for a few seconds.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    world.step(STEP, { flap: false, duck: false, pace: 0 }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
