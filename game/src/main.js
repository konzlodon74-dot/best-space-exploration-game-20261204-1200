// main.js — game loop wiring for Starwarden Survey. Owns the voyage state,
// docking/refuel/sample rules, win/lose checks, and the window.__stage(n)
// hooks used to stage real screenshot scenes.

import { makeWorld, allTargets, WORLD_W, WORLD_H } from './world.js';
import { makeShip, stepShip, collideAsteroids, speedOf, FUEL_MAX, HULL_MAX } from './ship.js';
import { makeScanner, fireScan, stepScanner, proximityDiscover } from './scan.js';
import { makeInput, takeActions } from './input.js';
import { makeMission, logLine, onDiscover, collectSample, goalsMet, finishVoyage, GOAL_DISCOVERIES, GOAL_SAMPLES } from './log.js';
import { makeCamera, render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

let world, ship, mission, scanner, cam, showMap, elapsed;
const input = makeInput(canvas, (sx, sy) => ({ x: sx + cam.x, y: sy + cam.y }));

function newVoyage() {
  world = makeWorld();
  ship = makeShip(world.home.x, world.home.y + 90);
  mission = makeMission();
  scanner = makeScanner();
  cam = makeCamera();
  showMap = false;
  elapsed = 0;
  input.waypoint = null;
  logLine(mission, 'Contract accepted: chart the sector, bring samples home.', 'info');
  logLine(mission, `Need ${GOAL_DISCOVERIES} charted bodies + ${GOAL_SAMPLES} samples.`, 'info');
  logLine(mission, 'Fuel is precious — coast, scan, and plan your route.', 'info');
}
newVoyage();

function nearestDockable() {
  let best = null, bestD = 1e9;
  for (const t of allTargets(world)) {
    const d = Math.hypot(t.x - ship.x, t.y - ship.y);
    const reach = (t.r || 30) + 46;
    if (d < reach && d < bestD) { best = t; bestD = d; }
  }
  return best;
}

function doDock(target) {
  if (!target) return;
  if (ship.dockedAt) { // undock
    logLine(mission, `Undocked from ${ship.dockedAt.name}.`, 'info');
    ship.dockedAt = null;
    return;
  }
  if (speedOf(ship) > 130) {
    logLine(mission, 'Too fast to dock — brake with S / Down first.', 'info');
    return;
  }
  ship.dockedAt = target;
  ship.vx = 0; ship.vy = 0;
  if (target.type === 'depot' || target.type === 'home') {
    ship.fuel = FUEL_MAX;
    ship.hull = Math.min(HULL_MAX, ship.hull + 30);
    logLine(mission, `Refuelled and patched at ${target.name}.`, 'sample');
  }
  if (target.sample && collectSample(mission, target)) {
    // sample line already logged by collectSample
  } else if (target.type === 'planet' || target.type === 'site') {
    logLine(mission, `Docked at ${target.name} — nothing left to collect.`, 'info');
  }
  if (target.type === 'home' && goalsMet(mission)) {
    finishVoyage(mission, true, 'Contract fulfilled — samples delivered to Haven Station.');
  }
}

function step(dt) {
  elapsed += dt;
  mission.elapsed = elapsed;
  if (mission.state !== 'playing') return;

  for (const a of takeActions(input)) {
    if (a === 'scan') fireScan(scanner, ship, allTargets(world), (t, how) => onDiscover(mission, t, how));
    if (a === 'dock') doDock(nearestDockable());
    if (a === 'map') showMap = !showMap;
  }

  stepShip(ship, input, dt);
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));
  collideAsteroids(ship, world.asteroids, dt);
  stepScanner(scanner, allTargets(world), (t, how) => onDiscover(mission, t, how), dt);
  proximityDiscover(ship, allTargets(world), (t, how) => onDiscover(mission, t, how));

  // Lose conditions.
  if (ship.hull <= 0) {
    finishVoyage(mission, false, 'The hull gave out among the asteroids.');
  } else if (ship.fuel <= 0 && speedOf(ship) < 4 && !ship.dockedAt) {
    finishVoyage(mission, false, 'Out of fuel and adrift in the dark.');
  }

  // Camera follows the ship, clamped to the chart.
  cam.x = Math.max(0, Math.min(WORLD_W - W, ship.x - W / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - H, ship.y - H / 2));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const a of takeActions(input)) {
    if (a === 'restart' && mission.state !== 'playing') newVoyage();
    else input.actions.push(a);
  }
  step(dt);
  render(ctx, {
    world, ship, mission, scanner, input, cam,
    dockTarget: ship.dockedAt ? null : nearestDockable(),
    showMap, w: W, h: H, t: elapsed,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- screenshot staging: real game state, set up for the camera --------
window.__stage = function (n) {
  newVoyage();
  const byName = (name) => allTargets(world).find((t) => t.name === name);
  const chart = (name, how) => {
    const t = byName(name);
    if (t && !t.discovered) { t.discovered = true; onDiscover(mission, t, how); }
    return t;
  };
  if (n === 1) {
    // Cover: mid-flight near ringed Loomis, log already has finds.
    const p = byName('Loomis');
    ship.x = p.x - 330; ship.y = p.y + 150; ship.angle = -0.5;
    ship.vx = 120; ship.vy = -60; ship.thrusting = true;
    input.up = true; // hold the burn so the engine flame stays lit
    ship.fuel = 68; ship.hull = 84;
    chart('Verdania', 'scan');
    chart('Loomis', 'close');
    collectSample(mission, byName('Verdania'));
    input.waypoint = { x: p.x, y: p.y };
  } else if (n === 2) {
    // Scan pulse mid-sweep revealing the derelict and a depot.
    const d = byName('Derelict "Alder"');
    ship.x = d.x - 300; ship.y = d.y + 120; ship.angle = -0.35;
    ship.fuel = 81;
    scanner.pulses.push({ x: ship.x, y: ship.y, r: 330, hit: new Set() });
    chart('Cindervale', 'scan');
  } else if (n === 3) {
    // Docked at a planet, sample just collected, dock prompt state.
    const p = byName('Brinewell');
    ship.x = p.x + p.r + 30; ship.y = p.y + 10; ship.angle = Math.PI;
    ship.fuel = 54; ship.hull = 72;
    chart('Brinewell', 'close');
    chart('Ochre Prime', 'scan');
    collectSample(mission, p);
    ship.dockedAt = p;
  } else if (n === 4) {
    // Full star map with a waypoint set across the sector.
    ship.x = 1900; ship.y = 1500; ship.fuel = 77;
    for (const name of ['Verdania', 'Cindervale', 'Loomis', 'Brinewell', 'Derelict "Alder"', 'Depot Tern']) {
      chart(name, 'scan');
    }
    collectSample(mission, byName('Cindervale'));
    input.waypoint = { x: 3500, y: 1600 };
    showMap = true;
  }
  cam.x = Math.max(0, Math.min(WORLD_W - W, ship.x - W / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - H, ship.y - H / 2));
  render(ctx, {
    world, ship, mission, scanner, input, cam,
    dockTarget: null, showMap, w: W, h: H, t: elapsed,
  });
};
