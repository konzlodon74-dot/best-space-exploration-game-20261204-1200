// world.js — star-map generation: planets, derelict sites, fuel depots,
// asteroid fields and the parallax star layers. Fixed seed = same chart
// every voyage, so route planning is a real skill.

export const WORLD_W = 4200;
export const WORLD_H = 3200;

// Small deterministic PRNG (mulberry32) so the chart is stable.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANET_DEFS = [
  { name: 'Verdania',   x: 950,  y: 700,  r: 120, hue: 150, ring: false, sample: 'Chlorophyll spore mat' },
  { name: 'Cindervale', x: 2100, y: 520,  r: 95,  hue: 18,  ring: true,  sample: 'Basalt glass shard' },
  { name: 'Loomis',     x: 3300, y: 900,  r: 150, hue: 265, ring: true,  sample: 'Iridescent ring dust' },
  { name: 'Brinewell',  x: 1400, y: 1700, r: 105, hue: 205, ring: false, sample: 'Frozen brine crystal' },
  { name: 'Ochre Prime',x: 2600, y: 1900, r: 130, hue: 42,  ring: false, sample: 'Ochre sediment core' },
  { name: 'Nyxaris',    x: 3600, y: 2400, r: 90,  hue: 320, ring: true,  sample: 'Void-bloom pollen' },
  { name: 'Frosthaven', x: 800,  y: 2600, r: 110, hue: 185, ring: false, sample: 'Cryo-lichen flake' },
];

const SITE_DEFS = [
  { name: 'Derelict "Alder"',   x: 1700, y: 1100, kind: 'derelict', sample: 'Alder flight recorder' },
  { name: 'Signal Buoy K-7',    x: 2900, y: 1300, kind: 'buoy',     sample: 'K-7 telemetry spool' },
  { name: 'Wreck of the Pinnace', x: 2000, y: 2500, kind: 'derelict', sample: 'Pinnace nav core' },
  { name: 'Ancient Relay',      x: 3500, y: 1600, kind: 'relay',    sample: 'Relay glyph rubbing' },
];

export function makeWorld() {
  const rand = rng(20261204);
  const planets = PLANET_DEFS.map((p) => ({
    ...p, type: 'planet', discovered: false, sampled: false,
    bands: 3 + Math.floor(rand() * 3), tilt: (rand() - 0.5) * 0.5,
  }));
  const sites = SITE_DEFS.map((s) => ({
    ...s, type: 'site', discovered: false, sampled: false, r: 26,
  }));
  const depots = [
    { name: 'Haven Station', x: 500, y: 500, type: 'home', r: 44, discovered: true },
    { name: 'Depot Tern',    x: 2300, y: 1450, type: 'depot', r: 34, discovered: false },
    { name: 'Depot Quill',   x: 1500, y: 2250, type: 'depot', r: 34, discovered: false },
  ];
  // Asteroid fields: clusters that chew hull on contact.
  const asteroids = [];
  const fields = [ { x: 1900, y: 800, n: 26 }, { x: 3000, y: 2150, n: 30 }, { x: 1100, y: 2050, n: 22 } ];
  for (const f of fields) {
    for (let i = 0; i < f.n; i++) {
      asteroids.push({
        x: f.x + (rand() - 0.5) * 560,
        y: f.y + (rand() - 0.5) * 420,
        r: 10 + rand() * 22,
        rot: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 0.6,
        verts: Array.from({ length: 7 }, () => 0.7 + rand() * 0.5),
      });
    }
  }
  // Parallax star layers (screen-space wrap, drawn by render.js).
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({ x: rand(), y: rand(), layer: i % 3, size: 0.6 + rand() * 1.8, tw: rand() * Math.PI * 2 });
  }
  return { planets, sites, depots, asteroids, stars, home: depots[0] };
}

export function allTargets(world) {
  return [...world.planets, ...world.sites, ...world.depots];
}
