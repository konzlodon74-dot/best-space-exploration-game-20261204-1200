// ship.js — the survey ship SV Wanderer: thrust/drift physics, fuel burn,
// hull damage from asteroid strikes. Momentum is never damped for free:
// coasting is how you save fuel, braking costs fuel like any burn.

export const FUEL_MAX = 100;
export const HULL_MAX = 100;

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: FUEL_MAX, hull: HULL_MAX,
    thrusting: false, hitFlash: 0, dockedAt: null,
  };
}

const THRUST = 190;      // px/s^2
const TURN = 2.6;        // rad/s
const BURN = 4.2;        // fuel per second of thrust
const MAX_SPEED = 420;

export function stepShip(ship, input, dt) {
  ship.thrusting = false;
  if (ship.dockedAt) return;
  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;
  const wantThrust = input.up && ship.fuel > 0;
  const wantBrake = input.down && ship.fuel > 0;
  if (wantThrust) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - BURN * dt);
    ship.thrusting = true;
  } else if (wantBrake) {
    // Retro burn: kill velocity at the same fuel price.
    const damp = Math.max(0, 1 - 1.8 * dt);
    ship.vx *= damp; ship.vy *= damp;
    ship.fuel = Math.max(0, ship.fuel - BURN * dt);
    ship.thrusting = true;
  }
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAX_SPEED) { ship.vx *= MAX_SPEED / sp; ship.vy *= MAX_SPEED / sp; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.hitFlash > 0) ship.hitFlash -= dt;
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Asteroid collision: bounce off and take hull damage scaled by impact speed.
export function collideAsteroids(ship, asteroids, dt) {
  for (const a of asteroids) {
    a.rot += a.spin * dt;
    const dx = ship.x - a.x, dy = ship.y - a.y;
    const d = Math.hypot(dx, dy);
    const min = a.r + 14;
    if (d > 0 && d < min) {
      const nx = dx / d, ny = dy / d;
      ship.x = a.x + nx * min; ship.y = a.y + ny * min;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.6 * dot * nx; ship.vy -= 1.6 * dot * ny;
        ship.hull = Math.max(0, ship.hull - Math.min(14, -dot * 0.09 + 2));
        ship.hitFlash = 0.35;
      }
    }
  }
}
