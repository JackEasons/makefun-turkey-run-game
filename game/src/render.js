// Gobble Dash — everything on screen, drawn with canvas shapes only:
// the turkey, the farmer, the farm, the forest, the kitchen, and the HUD.
// The playfield is a fixed 1280x720 logical area scaled to the window.

import { FIELD, STAGES, PALETTE, FONT, OBSTACLE, COLLECTIBLE } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

/** Deterministic decoration: the same stretch of ground always looks the same. */
function hash(n) {
  let h = Math.imul(n | 0, 2654435761) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function sky(stage, distance) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, stage.skyTop);
    g.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun and drifting clouds.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(1080, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 247, 232, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - distance * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 8, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function hills(stage, distance) {
    ctx.fillStyle = stage.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const h = 60 + hash(Math.floor((distance * 0.25 + x) / 80)) * 70;
      ctx.lineTo(x, FIELD.groundY - h);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Near trees / barn silhouettes.
    ctx.fillStyle = stage.hillNear;
    for (let i = 0; i < 9; i += 1) {
      const slot = Math.floor((distance * 0.5) / 190) + i;
      const tx = i * 190 - ((distance * 0.5) % 190);
      const th = 70 + hash(slot) * 90;
      const kind = hash(slot + 7);
      if (kind < 0.45) {
        // A pine.
        ctx.beginPath();
        ctx.moveTo(tx, FIELD.groundY - th - 40);
        ctx.lineTo(tx - 34, FIELD.groundY);
        ctx.lineTo(tx + 34, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      } else if (kind < 0.7) {
        // A round autumn tree.
        ctx.beginPath();
        ctx.arc(tx, FIELD.groundY - th, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(tx - 6, FIELD.groundY - th + 20, 12, 40);
      }
    }
  }

  function ground(stage, distance) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    // Fence posts scrolling past.
    ctx.fillStyle = '#6b4423';
    for (let i = 0; i < 12; i += 1) {
      const fx = i * 130 - (distance % 130);
      ctx.fillRect(fx, FIELD.groundY - 44, 8, 44);
    }
    ctx.fillRect(0, FIELD.groundY - 34, FIELD.width, 6);
    ctx.fillRect(0, FIELD.groundY - 16, FIELD.width, 6);
  }

  function drawTurkey(p, time, invulnerable) {
    const blink = invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const x = p.x;
    const ground = FIELD.groundY;
    const ducking = p.ducking;
    const top = p.y;
    const bodyH = ducking ? 44 : 78;
    const bodyY = ground - bodyH;
    const run = Math.sin(p.runPhase * 2) * (p.onGround ? 1 : 0);
    ctx.save();
    ctx.translate(x + 31, top + (ducking ? 40 : 39));
    // Fanned tail.
    ctx.fillStyle = PALETTE.tail[0];
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate((i * 0.42) + (ducking ? 0.5 : 0));
      ctx.fillStyle = PALETTE.tail[i + 2] || PALETTE.tail[0];
      ctx.beginPath();
      ctx.ellipse(-26, -6, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, bodyH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyLight;
    ctx.beginPath();
    ctx.ellipse(4, 6, 20, bodyH / 2 - 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping when airborne.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.save();
    ctx.translate(-4, -4);
    ctx.rotate(p.onGround ? run * 0.15 : -0.9);
    ctx.beginPath();
    ctx.ellipse(-8, 0, 18, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(18, -34, 10, 22);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(24, -40, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(34, -42);
    ctx.lineTo(46, -38);
    ctx.lineTo(34, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(30, -28, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.eye;
    ctx.beginPath();
    ctx.arc(27, -43, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Legs: a running scissor on the ground, tucked up in the air.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (p.onGround) {
      ctx.moveTo(-6, bodyH / 2 - 4);
      ctx.lineTo(-6 + run * 8, ground - top - (ducking ? 40 : 39) + 2);
      ctx.moveTo(8, bodyH / 2 - 4);
      ctx.lineTo(8 - run * 8, ground - top - (ducking ? 40 : 39) + 2);
    } else {
      ctx.moveTo(-6, bodyH / 2 - 4);
      ctx.lineTo(-12, bodyH / 2 + 8);
      ctx.moveTo(8, bodyH / 2 - 4);
      ctx.lineTo(14, bodyH / 2 + 8);
    }
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    // Gap 100: far behind, barely in frame. Gap 0: on top of the turkey.
    const x = 260 - 120 - gap * 2.4;
    if (x < -160) return;
    const y = FIELD.groundY;
    const bob = Math.sin(state.time * 14) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    // Legs.
    ctx.strokeStyle = '#2e2a26';
    ctx.lineWidth = 7;
    const leg = Math.sin(state.time * 14) * 12;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(-8 + leg, 0);
    ctx.moveTo(0, -52);
    ctx.lineTo(8 - leg, 0);
    ctx.stroke();
    // Body: blue shirt, overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-18, -96, 36, 48);
    ctx.fillStyle = '#3a5a80';
    ctx.fillRect(-14, -58, 28, 10);
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -108, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -118, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, -134, 22, 16);
    // An arm reaching for the turkey.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.lineTo(34, -76 + Math.sin(state.time * 14) * 4);
    ctx.stroke();
    ctx.restore();
  }

  function drawObstacle(e, time) {
    const k = e.kind;
    ctx.save();
    if (k === 'fence') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(e.x, e.y, 8, e.h);
      ctx.fillRect(e.x + e.w - 8, e.y, 8, e.h);
      ctx.fillRect(e.x, e.y + 8, e.w, 8);
      ctx.fillRect(e.x, e.y + e.h / 2, e.w, 8);
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(e.x - 2, e.y - 6, 12, 6);
      ctx.fillRect(e.x + e.w - 10, e.y - 6, 12, 6);
    } else if (k === 'hay') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.h / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a87c2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.h / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (k === 'log') {
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.ellipse(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a06a';
      ctx.beginPath();
      ctx.ellipse(e.x + 8, e.y + e.h / 2, 10, e.h / 2 - 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'dog') {
      const run = Math.sin(time * 18) * 6;
      ctx.fillStyle = '#5a4632';
      ctx.beginPath();
      ctx.ellipse(e.x + e.w / 2, e.y + 30, 40, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.x + e.w - 8, e.y + 12, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2e22';
      ctx.beginPath();
      ctx.moveTo(e.x + e.w - 20, e.y + 8);
      ctx.lineTo(e.x + e.w - 14, e.y - 8);
      ctx.lineTo(e.x + e.w - 8, e.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(e.x + 14, e.y + 44);
      ctx.lineTo(e.x + 8 + run, e.y + e.h);
      ctx.moveTo(e.x + e.w - 16, e.y + 44);
      ctx.lineTo(e.x + e.w - 10 - run, e.y + e.h);
      ctx.stroke();
      // A wagging tail.
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(e.x + 4, e.y + 22);
      ctx.quadraticCurveTo(e.x - 12, e.y + 6, e.x - 8, e.y - 6 + run);
      ctx.stroke();
    } else if (k === 'branch') {
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(e.x, e.y, e.w, 26);
      ctx.fillStyle = '#3f7031';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(e.x + 8 + i * 14, e.y + 30 + (i % 2) * 10, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e5534b';
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillText('▼', e.x + e.w / 2 - 10, e.y + e.h - 6);
    } else if (k === 'knife') {
      // A falling carving knife, with a shadow marking where it will land.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(e.x + e.w / 2, FIELD.groundY + 4, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
      ctx.rotate(0.5);
      ctx.fillStyle = PALETTE.knife;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(12, 10);
      ctx.lineTo(0, 30);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-5, 26, 10, 16);
      ctx.restore();
    } else if (k === 'oven') {
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = '#e8a33c';
      ctx.fillRect(e.x + 10, e.y + 12, e.w - 20, 26);
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.moveTo(e.x + 14, e.y + 30);
      ctx.lineTo(e.x + 30, e.y + 12);
      ctx.lineTo(e.x + 46, e.y + 30);
      ctx.lineTo(e.x + 62, e.y + 12);
      ctx.lineTo(e.x + 78, e.y + 30);
      ctx.lineTo(e.x + 94, e.y + 12);
      ctx.lineTo(e.x + e.w - 14, e.y + 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillRect(e.x + 10, e.y + 52, e.w - 20, e.h - 62);
      ctx.fillStyle = '#f7b267';
      ctx.font = 'bold 16px ' + FONT;
      ctx.fillText('OVEN', e.x + e.w / 2 - 22, e.y + e.h - 12);
    } else if (k === 'blade') {
      // A carving knife swinging on a post: slide under it.
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(e.x + e.w / 2 - 4, e.y, 8, e.h);
      const swing = Math.sin(time * 3) * 0.5;
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + 40);
      ctx.rotate(swing);
      ctx.fillStyle = PALETTE.knife;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(16, 70);
      ctx.lineTo(0, 92);
      ctx.lineTo(-16, 70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-7, -14, 14, 18);
      ctx.restore();
      ctx.fillStyle = '#e5534b';
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillText('▼', e.x + e.w / 2 - 10, e.y + e.h - 6);
    }
    ctx.restore();
  }

  function drawCollectible(e, time) {
    const bob = Math.sin(time * 4 + e.x * 0.01) * 4;
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2 + bob;
    ctx.save();
    if (e.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 8);
      ctx.lineTo(cx - 16, cy + 20);
      ctx.lineTo(cx - 2, cy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy + 8);
      ctx.lineTo(cx + 16, cy + 20);
      ctx.lineTo(cx + 2, cy + 14);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'pie') {
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 10);
      ctx.lineTo(cx + 14, cy + 10);
      ctx.lineTo(cx, cy - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2e6c9';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'feather') {
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 8, 16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();
    } else if (e.kind === 'gravy') {
      ctx.fillStyle = PALETTE.gravy;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(cx + 14, cy - 4, 10, 5);
    } else if (e.kind === 'decoy') {
      ctx.fillStyle = PALETTE.turkeyBody;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.head;
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 8, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state, screen) {
    const stage = STAGES[state.stage];
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(20, 14, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${state.score}`, 24, 33);
    ctx.font = '20px ' + FONT;
    ctx.fillText(`${state.metres} m  ·  ${stage.name}`, 300, 33);
    // Hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 560 + i * 36;
      ctx.fillStyle = i < state.lives ? PALETTE.heart : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx, 27, 9, 0, Math.PI * 2);
      ctx.arc(hx + 16, 27, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 8, 28);
      ctx.lineTo(hx + 24, 28);
      ctx.lineTo(hx + 8, 46);
      ctx.closePath();
      ctx.fill();
    }
    // Farmer gap bar: how close he is.
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(760, 22, 220, 18);
    ctx.fillStyle = state.farmerGap < 25 ? PALETTE.danger : PALETTE.good;
    ctx.fillRect(760, 22, 220 * (state.farmerGap / 100), 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText('FARMER', 986, 32);
    if (state.gravyTimer > 0) {
      ctx.fillStyle = PALETTE.good;
      ctx.fillText('GRAVY!', 1100, 32);
    }
    // Stage banner.
    if (state.banner > 0 && screen === SCREEN_PLAY) {
      ctx.globalAlpha = Math.min(1, state.banner);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.7)';
      const w = ctx.measureText(state.bannerText).width + 48;
      ctx.fillRect((FIELD.width - w) / 2, 84, w, 44);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 22px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(state.bannerText, FIELD.width / 2, 107);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  }

  function titleText(text, y, size, color) {
    ctx.fillStyle = color || PALETTE.text;
    ctx.font = `bold ${size}px ` + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(text, FIELD.width / 2, y);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    panel(240, 120, 800, 440);
    titleText('GOBBLE DASH', 200, 64, '#f2c94c');
    titleText('A turkey escape', 252, 26);
    titleText('Thanksgiving is coming. The farmer is coming faster.', 300, 20, PALETTE.muted);
    titleText('Run the farm, the forest and the kitchen —', 344, 20, PALETTE.muted);
    titleText('and do not end up on the table.', 372, 20, PALETTE.muted);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('SPACE / ↑ / CLICK — flap & jump (twice in the air)', FIELD.width / 2, 428);
    ctx.fillText('↓ / S — slide under branches and blades', FIELD.width / 2, 458);
    ctx.fillText('← → — ease off / push on   ·   P — pause   ·   M — mute', FIELD.width / 2, 488);
    ctx.fillText('Corn +10 · Pie +25 · Golden feather +50 · Gravy boat slips the farmer', FIELD.width / 2, 518);
    ctx.textAlign = 'left';
    if (best > 0) titleText(`Best escape: ${best}`, 590, 20, '#f2c94c');
    titleText('Press SPACE or click to run', 540, 24, '#7bc96f');
  }

  function drawPaused() {
    panel(440, 260, 400, 160);
    titleText('PAUSED', 320, 40);
    titleText('P or SPACE to keep running', 372, 20, PALETTE.muted);
  }

  function drawOver(state, best) {
    panel(280, 170, 720, 380);
    titleText(state.caughtBy === 'farmer' ? 'THE FARMER GOT YOU' : 'CAUGHT!', 240, 52, '#e5534b');
    titleText(state.caughtBy === 'farmer'
      ? 'He closed the gap while you dawdled.'
      : 'Three stumbles — and the farm wins.', 292, 22, PALETTE.muted);
    titleText(`You ran ${state.metres} m and scored ${state.score}`, 348, 26);
    titleText(`Best escape: ${best}`, 396, 22, '#f2c94c');
    titleText('Press SPACE or R to try again', 470, 24, '#7bc96f');
  }

  function drawWin(state, best) {
    panel(280, 170, 720, 380);
    titleText('ESCAPED!', 240, 56, '#7bc96f');
    titleText('Past the oven, out the door —', 300, 22, PALETTE.muted);
    titleText('Thanksgiving dinner is cancelled.', 330, 22, PALETTE.muted);
    titleText(`You ran ${state.metres} m and scored ${state.score}`, 386, 26);
    titleText(`Best escape: ${best}`, 434, 22, '#f2c94c');
    titleText('Press SPACE or R to run again', 494, 24, '#7bc96f');
  }

  return {
    draw(state, screen, best) {
      const stage = STAGES[state.stage];
      ctx.save();
      fit();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake * 24, (Math.random() - 0.5) * state.shake * 24);
      }
      sky(stage, state.distance);
      hills(stage, state.distance);
      ground(stage, state.distance);
      drawFarmer(state);
      for (const e of state.entities) {
        if (e.type === 'obstacle') drawObstacle(e, state.time);
        else if (!e.taken) drawCollectible(e, state.time);
      }
      drawTurkey(state.player, state.time, state.player.invulnerable);
      if (screen === SCREEN_TITLE) {
        drawHud(state, screen);
        drawTitle(state, best);
      } else if (screen === SCREEN_PLAY) {
        drawHud(state, screen);
      } else if (screen === SCREEN_PAUSED) {
        drawHud(state, screen);
        drawPaused();
      } else if (screen === SCREEN_OVER) {
        drawHud(state, screen);
        drawOver(state, best);
      } else if (screen === SCREEN_WIN) {
        drawHud(state, screen);
        drawWin(state, best);
      }
      ctx.restore();
    },
  };
}
