// scan.js — the survey pulse. Firing the scanner costs a little fuel and
// sweeps a ring out to SCAN_RANGE; every chartable body it touches is
// revealed on the chart (and named) even before you fly there.

export const SCAN_RANGE = 620;
export const SCAN_COST = 2;

export function makeScanner() {
  return { pulses: [], cooldown: 0 };
}

export function fireScan(scanner, ship, targets, onDiscover) {
  if (scanner.cooldown > 0 || ship.fuel < SCAN_COST || ship.dockedAt) return false;
  ship.fuel -= SCAN_COST;
  scanner.cooldown = 1.2;
  scanner.pulses.push({ x: ship.x, y: ship.y, r: 10, hit: new Set() });
  return true;
}

export function stepScanner(scanner, targets, onDiscover, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  for (const p of scanner.pulses) {
    p.r += 520 * dt;
    for (const t of targets) {
      if (p.hit.has(t)) continue;
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (d <= p.r && d <= SCAN_RANGE) {
        p.hit.add(t);
        if (!t.discovered) { t.discovered = true; onDiscover(t, 'scan'); }
      }
    }
  }
  scanner.pulses = scanner.pulses.filter((p) => p.r <= SCAN_RANGE + 40);
}

// Passive proximity discovery: anything you fly close to gets charted too.
export function proximityDiscover(ship, targets, onDiscover) {
  for (const t of targets) {
    if (t.discovered) continue;
    if (Math.hypot(t.x - ship.x, t.y - ship.y) < 260) {
      t.discovered = true;
      onDiscover(t, 'close');
    }
  }
}
