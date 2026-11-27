// Gobble Dash — the simulation: one turkey, one farmer, three escapes.
// The turkey runs at a fixed screen x while the world scrolls past; the
// farmer closes in whenever the turkey stumbles. Everything here is pure
// numbers (no drawing, no sound) so the screenshot autopilot can play it.

import {
  FIELD, STEP, PX_PER_METRE, TURKEY, LIVES, FARMER, STAGES,
  OBSTACLE, COLLECTIBLE, STAGE_OBSTACLES, SPAWN, STAGE_BONUS, ESCAPE_BONUS,
  GRAVY_SECONDS, DECOY_GAP,
} from './config.js';
import { range, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_COLLECT = 2;
export const EVENT_STAGE = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_BARK = 32;

const GRAVITY = TURKEY.gravity;

/** An obstacle's box, in world (screen) coordinates. Duck-type ones hang from above. */
function obstacleBox(kind, x, groundY) {
  const def = OBSTACLE[kind];
  if (def.duck) {
    // A low branch or a swinging blade: it hangs in the air, the turkey
    // slides under. Its box starts 120 px up, so a turkey still in the air
    // from the jump before it clears the top edge instead of landing on it.
    return { x, y: groundY - 120, w: def.width, h: 60 };
  }
  return { x, y: groundY - def.height, w: def.width, h: def.height };
}

export function createWorld(random) {
  const state = {
    player: {
      x: TURKEY.x,
      y: FIELD.groundY - TURKEY.height,
      vy: 0,
      onGround: true,
      ducking: false,
      slideTimer: 0,
      flapsUsed: 0,
      invulnerable: 0,
      runPhase: 0,
    },
    distance: 0,
    metres: 0,
    score: 0,
    lives: LIVES,
    stage: 0,
    farmerGap: FARMER.startGap,
    cleanTimer: 0,
    gravyTimer: 0,
    shake: 0,
    banner: 0,
    bannerText: '',
    entities: [],
    nextSpawnAt: 420,
    over: false,
    won: false,
    caughtBy: '',
    time: 0,
  };

  function stageSpeed() {
    return STAGES[state.stage].speed;
  }

  function spawnPattern() {
    const stage = state.stage;
    const kinds = STAGE_OBSTACLES[stage];
    const roll = random();
    const baseX = SPAWN.aheadX + range(random, 0, 120);
    // A corn arc over the obstacle: jumping for it is the risk/reward of the run.
    function cornArc(x, height) {
      for (let i = 0; i < 3; i += 1) {
        state.entities.push({
          type: 'collect', kind: 'corn', x: x + i * 44,
          y: FIELD.groundY - height - (i === 1 ? 46 : 0),
          w: COLLECTIBLE.corn.size, h: COLLECTIBLE.corn.size, taken: false,
        });
      }
    }
    function collectible(kind, x, y) {
      const def = COLLECTIBLE[kind];
      state.entities.push({ type: 'collect', kind, x, y, w: def.size, h: def.size, taken: false });
    }
    if (roll < 0.62) {
      const kind = pick(random, kinds);
      const box = obstacleBox(kind, baseX, FIELD.groundY);
      state.entities.push({ type: 'obstacle', kind, ...box, passed: false, vy: 0 });
      if (kind === 'knife') {
        // A falling knife starts high and drops onto the path ahead.
        const last = state.entities[state.entities.length - 1];
        last.y = -80;
        last.vy = 0;
        last.fallX = baseX;
      }
      if (random() < 0.55) cornArc(baseX + 10, 130);
    } else if (roll < 0.8) {
      // Two in a row: jump the first, slide under the second (or the other way round).
      const first = pick(random, kinds.filter((k) => !OBSTACLE[k].duck));
      const second = pick(random, kinds.filter((k) => OBSTACLE[k].duck));
      const a = obstacleBox(first, baseX, FIELD.groundY);
      const b = obstacleBox(second, baseX + 340, FIELD.groundY);
      state.entities.push({ type: 'obstacle', kind: first, ...a, passed: false, vy: 0 });
      state.entities.push({ type: 'obstacle', kind: second, ...b, passed: false, vy: 0 });
      cornArc(baseX + 430, 130);
    } else if (roll < 0.9) {
      // A breather: a line of corn on the ground, worth the risk of the pace.
      for (let i = 0; i < 4; i += 1) {
        collectible('corn', baseX + i * 56, FIELD.groundY - 40);
      }
    } else if (roll < 0.95) {
      // A rare treat, floating at flap height.
      collectible(pick(random, ['pie', 'feather']), baseX, FIELD.groundY - 190);
    } else {
      // The rarest finds: a gravy boat (the farmer slips) or a decoy turkey.
      collectible(pick(random, ['gravy', 'decoy']), baseX, FIELD.groundY - 60);
    }
  }

  function turkeyBox() {
    const p = state.player;
    const height = p.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: p.x + 6, y: p.y + (TURKEY.height - height), w: TURKEY.width - 12, h: height };
  }

  function hit() {
    const p = state.player;
    state.lives -= 1;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.hitCost);
    state.cleanTimer = 0;
    p.invulnerable = TURKEY.invulnerable;
    state.shake = 0.35;
    if (state.lives <= 0) {
      state.over = true;
      state.caughtBy = 'hits';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function collect(entity) {
    entity.taken = true;
    const kind = entity.kind;
    if (kind === 'corn') {
      state.score += COLLECTIBLE.corn.points;
      state.farmerGap = Math.min(100, state.farmerGap + FARMER.cornGain);
    } else if (kind === 'pie') {
      state.score += COLLECTIBLE.pie.points;
      state.farmerGap = Math.min(100, state.farmerGap + FARMER.pieGain);
    } else if (kind === 'feather') {
      state.score += COLLECTIBLE.feather.points;
      state.farmerGap = Math.min(100, state.farmerGap + FARMER.featherGain);
    } else if (kind === 'gravy') {
      state.gravyTimer = GRAVY_SECONDS;
    } else if (kind === 'decoy') {
      state.farmerGap = Math.min(100, state.farmerGap + DECOY_GAP);
    }
    return EVENT_COLLECT;
  }

  function advanceStage() {
    if (state.stage >= STAGES.length - 1) {
      state.won = true;
      state.over = true;
      state.score += ESCAPE_BONUS;
      return EVENT_WIN | EVENT_OVER;
    }
    state.stage += 1;
    state.score += STAGE_BONUS;
    state.farmerGap = Math.min(100, state.farmerGap + 15);
    state.banner = 2.2;
    state.bannerText = `${STAGES[state.stage].name} — ${STAGES[state.stage].subtitle}`;
    return EVENT_STAGE;
  }

  return {
    state,

    /**
     * Jump the run straight to a stage (screenshot staging only): the turkey
     * starts that stage fresh, the farmer falls back, and the world is clear.
     */
    skipToStage(index) {
      this.reset();
      state.stage = index;
      state.distance = index === 0 ? 0 : STAGES[index - 1].endMetres * PX_PER_METRE;
      state.metres = Math.floor(state.distance / PX_PER_METRE);
      state.banner = 2.2;
      state.bannerText = `${STAGES[index].name} — ${STAGES[index].subtitle}`;
    },

    reset() {
      const p = state.player;
      p.y = FIELD.groundY - TURKEY.height;
      p.vy = 0;
      p.onGround = true;
      p.ducking = false;
      p.slideTimer = 0;
      p.flapsUsed = 0;
      p.invulnerable = 0;
      p.runPhase = 0;
      state.distance = 0;
      state.metres = 0;
      state.score = 0;
      state.lives = LIVES;
      state.stage = 0;
      state.farmerGap = FARMER.startGap;
      state.cleanTimer = 0;
      state.gravyTimer = 0;
      state.shake = 0;
      state.banner = 2.2;
      state.bannerText = `${STAGES[0].name} — ${STAGES[0].subtitle}`;
      state.entities = [];
      state.nextSpawnAt = 420;
      state.over = false;
      state.won = false;
      state.caughtBy = '';
      state.time = 0;
    },

    /**
     * Advance the world one fixed step. `controls` is {flap, duck, pace};
     * `attract` runs the title-screen demo (no obstacles, no farmer).
     */
    step(dt, controls, attract) {
      if (state.over) return EVENT_NONE;
      const p = state.player;
      state.time += dt;
      let events = EVENT_NONE;

      const speed = attract ? 160 : stageSpeed() * (1 + (controls.pace || 0) * 0.12);
      state.distance += speed * dt;
      state.metres = Math.floor(state.distance / PX_PER_METRE);
      p.runPhase += dt * (speed / 28);

      // The farmer gains ground every second; clean running buys a little back.
      if (!attract) {
        state.farmerGap -= FARMER.drainPerSecond * dt;
        state.cleanTimer += dt;
        if (state.cleanTimer >= 10) {
          state.farmerGap = Math.min(100, state.farmerGap + FARMER.cleanBonus);
          state.cleanTimer = 0;
        }
        if (state.gravyTimer > 0) state.gravyTimer -= dt;
        if (state.farmerGap <= 0) {
          state.farmerGap = 0;
          state.over = true;
          state.caughtBy = 'farmer';
          return EVENT_OVER;
        }
      }
      if (state.banner > 0) state.banner -= dt;
      if (state.shake > 0) state.shake -= dt;
      if (p.invulnerable > 0) p.invulnerable -= dt;

      // Flap: once from the ground, once more in the air.
      if (controls.flap && !attract) {
        if (p.onGround) {
          p.vy = -TURKEY.jumpSpeed;
          p.onGround = false;
          p.flapsUsed = 1;
          p.ducking = false;
          p.slideTimer = 0;
        } else if (p.flapsUsed < 2) {
          p.vy = -TURKEY.doubleFlapSpeed;
          p.flapsUsed = 2;
        }
      }
      // Duck / slide: only on the ground, and it cancels a jump's rise.
      if (controls.duck && p.onGround && !attract) {
        p.slideTimer = TURKEY.slideTime;
      }
      p.ducking = p.slideTimer > 0;
      if (p.slideTimer > 0) p.slideTimer -= dt;

      // Vertical physics.
      if (!p.onGround) {
        p.vy += GRAVITY * dt;
        p.y += p.vy * dt;
        if (p.y >= FIELD.groundY - TURKEY.height) {
          p.y = FIELD.groundY - TURKEY.height;
          p.vy = 0;
          p.onGround = true;
          p.flapsUsed = 0;
        }
      }

      if (!attract) {
        // Spawn ahead as the turkey covers ground.
        if (state.distance >= state.nextSpawnAt) {
          spawnPattern();
          state.nextSpawnAt = state.distance + range(random, SPAWN.minGapPx, SPAWN.maxGapPx);
        }
        // Stage ends are distance gates.
        if (state.metres >= STAGES[state.stage].endMetres) {
          events |= advanceStage();
          if (state.over) return events;
        }
      }

      // Move the world left; falling knives drop as well.
      const box = turkeyBox();
      for (let i = state.entities.length - 1; i >= 0; i -= 1) {
        const e = state.entities[i];
        e.x -= speed * dt;
        if (e.kind === 'knife' && e.type === 'obstacle') {
          e.vy += 2400 * dt;
          e.y += e.vy * dt;
          if (e.y > FIELD.groundY - OBSTACLE.knife.height) e.y = FIELD.groundY - OBSTACLE.knife.height;
        }
        if (e.x + e.w < -220) {
          state.entities.splice(i, 1);
          continue;
        }
        if (attract) continue;
        const overlap = e.x < box.x + box.w && e.x + e.w > box.x && e.y < box.y + box.h && e.y + e.h > box.y;
        if (e.type === 'obstacle') {
          if (!e.passed && e.x + e.w < box.x) {
            e.passed = true;
            state.score += OBSTACLE[e.kind].points;
          }
          if (overlap && p.invulnerable <= 0 && state.gravyTimer <= 0) {
            events |= hit();
            if (state.over) return events;
            if (e.kind === 'dog') events |= EVENT_BARK;
          }
        } else if (e.type === 'collect' && !e.taken && overlap) {
          events |= collect(e);
          if (e.kind === 'gravy' || e.kind === 'decoy') {
            // A treat worth noticing: the farmer is set back, visibly.
            state.banner = 1.4;
            state.bannerText = e.kind === 'gravy' ? 'Gravy boat! The farmer slips!' : 'Decoy! The farmer chases the wrong bird!';
          }
        }
      }
      return events;
    },
  };
}
