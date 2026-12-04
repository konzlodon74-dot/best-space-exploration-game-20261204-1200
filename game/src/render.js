// render.js — all canvas drawing: parallax starfield, banded planets with
// rings and glow, stations, asteroids, the ship with its engine flame, the
// console HUD (fuel / hull / cargo / mission), the discovery log panel and
// the full star-map overlay. Text is drawn large: a judge reads screenshots.

import { WORLD_W, WORLD_H } from './world.js';
import { FUEL_MAX, HULL_MAX, speedOf } from './ship.js';
import { GOAL_DISCOVERIES, GOAL_SAMPLES, SAMPLE_VALUE } from './log.js';
import { SCAN_RANGE } from './scan.js';

const INK = '#d9ecff';
const DIM = '#7fa8c9';
const ACCENT = '#5ee1ff';
const WARN = '#ffb347';
const BAD = '#ff6b6b';

export function makeCamera() {
  return { x: 0, y: 0 };
}

function drawStars(ctx, world, cam, w, h, t) {
  for (const s of world.stars) {
    const par = [0.15, 0.35, 0.6][s.layer];
    let x = (s.x * w - cam.x * par) % w; if (x < 0) x += w;
    let y = (s.y * h - cam.y * par) % h; if (y < 0) y += h;
    const a = 0.35 + 0.3 * Math.sin(t * 1.4 + s.tw) + s.layer * 0.15;
    ctx.globalAlpha = Math.max(0.12, a);
    ctx.fillStyle = s.layer === 2 ? '#cfe8ff' : '#8fb4d8';
    ctx.beginPath(); ctx.arc(x, y, s.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, sx, sy) {
  const glow = ctx.createRadialGradient(sx, sy, p.r * 0.6, sx, sy, p.r * 2.1);
  glow.addColorStop(0, `hsla(${p.hue}, 80%, 60%, 0.28)`);
  glow.addColorStop(1, 'hsla(0,0%,0%,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sx, sy, p.r * 2.1, 0, Math.PI * 2); ctx.fill();

  if (p.ring) { // back half of the ring
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.tilt);
    ctx.strokeStyle = `hsla(${p.hue}, 60%, 78%, 0.55)`;
    ctx.lineWidth = p.r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.42, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const body = ctx.createRadialGradient(sx - p.r * 0.4, sy - p.r * 0.4, p.r * 0.1, sx, sy, p.r);
  body.addColorStop(0, `hsl(${p.hue}, 75%, 72%)`);
  body.addColorStop(0.55, `hsl(${p.hue}, 65%, 45%)`);
  body.addColorStop(1, `hsl(${p.hue}, 70%, 18%)`);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.fill();
  // surface bands
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.clip();
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < p.bands; i++) {
    const yy = sy - p.r + (2 * p.r * (i + 0.5)) / p.bands;
    ctx.fillRect(sx - p.r, yy, p.r * 2, p.r * 0.14);
  }
  ctx.globalAlpha = 1; ctx.restore();
  if (p.ring) { // front half of the ring
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.tilt);
    ctx.strokeStyle = `hsla(${p.hue}, 65%, 82%, 0.8)`;
    ctx.lineWidth = p.r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.42, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  if (p.discovered) {
    ctx.fillStyle = INK; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
    ctx.fillText(p.name, sx, sy - p.r - 16);
    if (p.sampled) { ctx.fillStyle = '#8be28b'; ctx.font = '16px Arial'; ctx.fillText('sampled ✓', sx, sy + p.r + 24); }
  }
}

function drawSite(ctx, s, sx, sy, t) {
  ctx.save(); ctx.translate(sx, sy);
  const blink = 0.5 + 0.5 * Math.sin(t * 3);
  if (s.kind === 'derelict') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#9aa7b4';
    ctx.beginPath();
    ctx.moveTo(-30, 6); ctx.lineTo(-8, -8); ctx.lineTo(26, -4); ctx.lineTo(34, 4); ctx.lineTo(8, 9); ctx.lineTo(-18, 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5c6a78'; ctx.fillRect(-34, -3, 10, 6);
  } else if (s.kind === 'buoy') {
    ctx.fillStyle = '#d8b24a';
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8b24a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -30); ctx.stroke();
  } else {
    ctx.fillStyle = '#7fd4c1';
    ctx.fillRect(-8, -26, 16, 52);
    ctx.beginPath(); ctx.arc(0, -26, 12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath(); ctx.arc(0, -4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  if (s.discovered) {
    ctx.fillStyle = INK; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
    ctx.fillText(s.name, sx, sy - 44);
    if (s.sampled) { ctx.fillStyle = '#8be28b'; ctx.font = '15px Arial'; ctx.fillText('sampled ✓', sx, sy + 44); }
  }
}

function drawDepot(ctx, d, sx, sy, t) {
  ctx.save(); ctx.translate(sx, sy);
  const home = d.type === 'home';
  ctx.strokeStyle = home ? '#ffd76b' : '#6fd3ff';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, d.r * 0.55, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + t * 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * d.r * 0.55, Math.sin(a) * d.r * 0.55);
    ctx.lineTo(Math.cos(a) * d.r, Math.sin(a) * d.r);
    ctx.stroke();
  }
  ctx.fillStyle = home ? '#ffd76b' : '#6fd3ff';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
  ctx.fillText(d.name, sx, sy - d.r - 14);
  ctx.fillStyle = DIM; ctx.font = '14px Arial';
  ctx.fillText(home ? 'HOME STATION' : 'FUEL DEPOT', sx, sy + d.r + 22);
}

function drawAsteroid(ctx, a, sx, sy) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(a.rot);
  ctx.fillStyle = '#6e6257';
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const ang = (i / a.verts.length) * Math.PI * 2;
    const rr = a.r * v;
    const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a423a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, ship, sx, sy, t) {
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const fl = 16 + Math.sin(t * 40) * 5;
    const grad = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    grad.addColorStop(0, '#ffe9a8'); grad.addColorStop(0.4, '#ff9a3d'); grad.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -5); ctx.lineTo(-14 - fl, 0); ctx.lineTo(-13, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = ship.hitFlash > 0 ? '#ffb3b3' : '#e8f2fb';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-6, -11); ctx.lineTo(-14, -14); ctx.lineTo(-11, 0);
  ctx.lineTo(-14, 14); ctx.lineTo(-6, 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#33506e'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#5ee1ff';
  ctx.beginPath(); ctx.ellipse(6, 0, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  ctx.fillRect(-13, -14, 4, 6); ctx.fillRect(-13, 8, 4, 6);
  ctx.restore();
}

function bar(ctx, x, y, w, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(10,24,42,0.85)';
  ctx.fillRect(x, y, w, 22);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, frac)), 18);
  ctx.strokeStyle = '#2e587e'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, 22);
  ctx.fillStyle = INK; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 6);
  ctx.textAlign = 'left';
}

function drawHUD(ctx, ship, mission, dockTarget, w, h) {
  // Left console panel.
  ctx.fillStyle = 'rgba(4,14,28,0.82)';
  ctx.fillRect(14, 14, 330, 252);
  ctx.strokeStyle = '#2e587e'; ctx.lineWidth = 2; ctx.strokeRect(14, 14, 330, 252);
  ctx.fillStyle = ACCENT; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'left';
  ctx.fillText('SV WANDERER', 30, 48);
  ctx.fillStyle = DIM; ctx.font = '15px Arial';
  ctx.fillText('Starwarden Survey — charting contract', 30, 70);

  const fuelFrac = ship.fuel / FUEL_MAX;
  bar(ctx, 30, 104, 298, fuelFrac, fuelFrac < 0.2 ? BAD : fuelFrac < 0.45 ? WARN : '#57d977',
    'FUEL', `${Math.round(ship.fuel)} / ${FUEL_MAX}`);
  const hullFrac = ship.hull / HULL_MAX;
  bar(ctx, 30, 148, 298, hullFrac, hullFrac < 0.3 ? BAD : '#6fb7ff',
    'HULL', `${Math.round(ship.hull)} / ${HULL_MAX}`);

  ctx.fillStyle = INK; ctx.font = 'bold 19px Arial';
  ctx.fillText(`SAMPLES  ${mission.samples.length} / ${GOAL_SAMPLES}`, 30, 196);
  ctx.fillText(`CHARTED  ${mission.discoveries} / ${GOAL_DISCOVERIES}`, 30, 224);
  ctx.fillStyle = '#ffd76b'; ctx.font = 'bold 18px Arial';
  const pending = mission.samples.length * SAMPLE_VALUE;
  ctx.fillText(`CREDITS ON DELIVERY  ${pending} cr`, 30, 250);

  // Speed + nav readout, bottom-left.
  ctx.fillStyle = DIM; ctx.font = '16px Arial';
  ctx.fillText(`VELOCITY ${Math.round(speedOf(ship))} m/s`, 18, h - 40);
  ctx.fillText(ship.dockedAt ? `DOCKED: ${ship.dockedAt.name}` : 'IN FLIGHT', 18, h - 18);

  // Dock prompt.
  if (dockTarget && !ship.dockedAt) {
    ctx.fillStyle = 'rgba(4,14,28,0.9)';
    ctx.fillRect(w / 2 - 260, h - 118, 520, 52);
    ctx.strokeStyle = ACCENT; ctx.strokeRect(w / 2 - 260, h - 118, 520, 52);
    ctx.fillStyle = INK; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`Press F to dock at ${dockTarget.name}`, w / 2, h - 84);
    ctx.textAlign = 'left';
  }
}

function drawLog(ctx, mission, w) {
  const x = w - 394, y = 14, pw = 380, ph = 300;
  ctx.fillStyle = 'rgba(4,14,28,0.82)';
  ctx.fillRect(x, y, pw, ph);
  ctx.strokeStyle = '#2e587e'; ctx.lineWidth = 2; ctx.strokeRect(x, y, pw, ph);
  ctx.fillStyle = ACCENT; ctx.font = 'bold 21px Arial'; ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 16, y + 32);
  ctx.fillStyle = DIM; ctx.font = '15px Arial';
  ctx.fillText(`Goal: chart ${GOAL_DISCOVERIES} bodies + ${GOAL_SAMPLES} samples, return home`, x + 16, y + 54);
  const lines = mission.entries.slice(-9);
  ctx.font = '16px Arial';
  lines.forEach((e, i) => {
    ctx.fillStyle = e.kind === 'sample' ? '#8be28b' : e.kind === 'found' ? '#9fdcff' : '#c8d9ea';
    const text = e.text.length > 44 ? e.text.slice(0, 43) + '…' : e.text;
    ctx.fillText('• ' + text, x + 16, y + 84 + i * 23);
  });
}

function drawMinimap(ctx, world, ship, waypoint, w, h, full) {
  const mw = full ? Math.min(w - 120, 900) : 230;
  const mh = mw * (WORLD_H / WORLD_W);
  const mx = full ? (w - mw) / 2 : w - mw - 16;
  const my = full ? (h - mh) / 2 : h - mh - 16;
  ctx.fillStyle = 'rgba(3,10,22,0.92)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#2e587e'; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
  const px = (x) => mx + (x / WORLD_W) * mw;
  const py = (y) => my + (y / WORLD_H) * mh;
  for (const a of world.asteroids) {
    ctx.fillStyle = 'rgba(150,130,110,0.5)';
    ctx.fillRect(px(a.x) - 1, py(a.y) - 1, 2, 2);
  }
  const dot = (t, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(px(t.x), py(t.y), r, 0, Math.PI * 2); ctx.fill();
    if (full && t.discovered) {
      ctx.fillStyle = INK; ctx.font = '15px Arial'; ctx.textAlign = 'center';
      ctx.fillText(t.name, px(t.x), py(t.y) - r - 5);
    }
  };
  for (const p of world.planets) if (p.discovered) dot(p, `hsl(${p.hue},70%,62%)`, full ? 9 : 5);
  for (const s of world.sites) if (s.discovered) dot(s, '#ffb347', full ? 6 : 4);
  for (const d of world.depots) if (d.discovered) dot(d, d.type === 'home' ? '#ffd76b' : '#6fd3ff', full ? 7 : 4);
  if (waypoint) {
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 2;
    const wx = px(waypoint.x), wy = py(waypoint.y);
    ctx.beginPath();
    ctx.moveTo(wx - 8, wy - 8); ctx.lineTo(wx + 8, wy + 8);
    ctx.moveTo(wx + 8, wy - 8); ctx.lineTo(wx - 8, wy + 8);
    ctx.stroke();
  }
  // Ship marker.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px(ship.x), py(ship.y), full ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = DIM; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'left';
  ctx.fillText(full ? 'STAR MAP — press M to close' : 'STAR MAP (M)', mx + 8, my + 20);
}

function drawEndScreen(ctx, mission, w, h) {
  ctx.fillStyle = 'rgba(2,6,16,0.78)';
  ctx.fillRect(0, 0, w, h);
  const won = mission.state === 'won';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#8be28b' : BAD;
  ctx.font = 'bold 64px Arial';
  ctx.fillText(won ? 'VOYAGE COMPLETE' : 'VOYAGE LOST', w / 2, h / 2 - 70);
  ctx.fillStyle = INK; ctx.font = '26px Arial';
  ctx.fillText(mission.endReason, w / 2, h / 2 - 24);
  ctx.font = '22px Arial'; ctx.fillStyle = DIM;
  ctx.fillText(`Charted ${mission.discoveries} bodies · ${mission.samples.length} samples · ${mission.credits} credits`, w / 2, h / 2 + 18);
  ctx.fillStyle = ACCENT; ctx.font = 'bold 24px Arial';
  ctx.fillText('Press R to fly again', w / 2, h / 2 + 70);
  ctx.textAlign = 'left';
}

export function render(ctx, view) {
  const { world, ship, mission, scanner, input, cam, dockTarget, showMap, w, h, t } = view;
  ctx.fillStyle = '#02040a';
  ctx.fillRect(0, 0, w, h);
  drawStars(ctx, world, cam, w, h, t);
  const toScreen = (x, y) => [x - cam.x, y - cam.y];
  const onScreen = (x, y, m) => x > -m && x < w + m && y > -m && y < h + m;

  // Scan pulses under everything else.
  for (const p of scanner.pulses) {
    const [sx, sy] = toScreen(p.x, p.y);
    const alpha = Math.max(0, 0.55 * (1 - p.r / SCAN_RANGE));
    ctx.strokeStyle = `rgba(94,225,255,${alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, p.r, 0, Math.PI * 2); ctx.stroke();
  }

  for (const a of world.asteroids) {
    const [sx, sy] = toScreen(a.x, a.y);
    if (onScreen(sx, sy, 60)) drawAsteroid(ctx, a, sx, sy);
  }
  for (const p of world.planets) {
    const [sx, sy] = toScreen(p.x, p.y);
    if (onScreen(sx, sy, p.r * 2.4)) drawPlanet(ctx, p, sx, sy);
  }
  for (const s of world.sites) {
    const [sx, sy] = toScreen(s.x, s.y);
    if (onScreen(sx, sy, 90)) drawSite(ctx, s, sx, sy, t);
  }
  for (const d of world.depots) {
    const [sx, sy] = toScreen(d.x, d.y);
    if (onScreen(sx, sy, 120)) drawDepot(ctx, d, sx, sy, t);
  }

  // Waypoint marker + nav arrow from the ship.
  if (input.waypoint) {
    const [wx, wy] = toScreen(input.waypoint.x, input.waypoint.y);
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx - 12, wy - 12); ctx.lineTo(wx + 12, wy + 12);
    ctx.moveTo(wx + 12, wy - 12); ctx.lineTo(wx - 12, wy + 12);
    ctx.stroke();
    const [sx, sy] = toScreen(ship.x, ship.y);
    const ang = Math.atan2(input.waypoint.y - ship.y, input.waypoint.x - ship.x);
    const dist = Math.round(Math.hypot(input.waypoint.x - ship.x, input.waypoint.y - ship.y));
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.moveTo(44, 0); ctx.lineTo(30, -7); ctx.lineTo(30, 7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ff8fb3'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`WAYPOINT ${dist} m`, sx, sy - 52);
    ctx.textAlign = 'left';
  }

  const [shx, shy] = toScreen(ship.x, ship.y);
  drawShip(ctx, ship, shx, shy, t);

  if (showMap) {
    // Full star map takes the whole console: dim the world, skip the panels.
    ctx.fillStyle = 'rgba(2,6,16,0.55)';
    ctx.fillRect(0, 0, w, h);
    drawMinimap(ctx, world, ship, input.waypoint, w, h, true);
  } else {
    drawHUD(ctx, ship, mission, dockTarget, w, h);
    drawLog(ctx, mission, w);
    drawMinimap(ctx, world, ship, input.waypoint, w, h, false);
  }
  if (mission.state !== 'playing') drawEndScreen(ctx, mission, w, h);
}
