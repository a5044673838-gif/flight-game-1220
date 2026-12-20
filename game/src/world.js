// world.js — seeded polar coast: missions, survey rings, thermals, hazards, strip.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const MISSIONS = [
  { id: 1, name: "Dawn Chart", rings: 6, ringR: 46, wind: 3, seconds: 240, fuel: 100,
    blurb: "Six wide rings over calm fjords. Learn the thermals, then splash down." },
  { id: 2, name: "Glacier Line", rings: 9, ringR: 36, wind: 8, seconds: 270, fuel: 92,
    blurb: "Nine tighter rings past the glacier front. Crosswind pushes you sideways." },
  { id: 3, name: "Aurora Run", rings: 12, ringR: 28, wind: 14, seconds: 300, fuel: 84,
    blurb: "Twelve small rings in gusting polar night. Turbines, birds, thin fuel." },
];
export function buildWorld(mission, seed = 1220) {
  const rnd = seededRandom(seed * 97 + mission.id * 131);
  const rings = [];
  let x = 0, z = 900, alt = 330;
  for (let i = 0; i < mission.rings; i++) {
    rings.push({ x, z, alt, r: mission.ringR, done: false, label: "R" + (i + 1) });
    x += (rnd() - 0.5) * 900;
    x = Math.max(-1300, Math.min(1300, x));
    z += 950 + rnd() * 450;
    alt = Math.max(210, Math.min(620, alt + (rnd() - 0.45) * 260));
  }
  const thermals = rings.filter((_, i) => i % 2 === 1).map((r, i) => ({
    x: r.x + (i % 2 ? -260 : 260), z: r.z - 420, r: 150, strength: 26 + i * 3,
  }));
  const islands = [], peaks = [], turbines = [], birds = [], bergs = [];
  for (let i = 0; i < 46; i++) {
    const iz = -600 + i * 420 + rnd() * 260;
    const side = i % 2 ? 1 : -1;
    islands.push({ x: side * (650 + rnd() * 1500), z: iz, w: 420 + rnd() * 760, h: 70 + rnd() * 190, pine: 4 + (rnd() * 9 | 0), snow: rnd() });
    peaks.push({ x: side * (1700 + rnd() * 1700), z: iz + 180, w: 900 + rnd() * 900, h: 360 + rnd() * 430 });
  }
  for (let i = 0; i < 7 + mission.id * 3; i++)
    turbines.push({ x: (rnd() - 0.5) * 2600, z: 1200 + i * 1250 + rnd() * 500, alt: 250 + rnd() * 180, phase: rnd() * 6.28 });
  for (let i = 0; i < 6 + mission.id * 2; i++)
    birds.push({ x: (rnd() - 0.5) * 1800, z: 1500 + i * 1400, alt: 300 + rnd() * 260, phase: rnd() * 6.28, drift: 18 + rnd() * 22 });
  for (let i = 0; i < 14; i++)
    bergs.push({ x: (rnd() - 0.5) * 3000, z: 500 + i * 950 + rnd() * 400, w: 90 + rnd() * 190, h: 46 + rnd() * 90 });
  const last = rings[rings.length - 1];
  const strip = { x: last.x * 0.4, z: last.z + 1500, alt: 60, heading: 0, length: 900, width: 130 };
  const lighthouse = { x: -780, z: 2600, alt: 150 };
  const town = { x: 980, z: 4200, houses: 26 };
  return { rings, thermals, islands, peaks, turbines, birds, bergs, strip, lighthouse, town, seed };
}
export function ringBearing(plane, target) {
  const dx = target.x - plane.x, dz = target.z - plane.z;
  const dist = Math.hypot(dx, dz);
  let bearing = Math.atan2(dx, dz) * 180 / Math.PI;
  if (bearing < 0) bearing += 360;
  return { dist, bearing };
}
export function relativeBearing(plane, target) {
  const { dist, bearing } = ringBearing(plane, target);
  let rel = bearing - plane.heading;
  while (rel > 180) rel -= 360;
  while (rel < -180) rel += 360;
  return { dist, bearing, rel };
}
