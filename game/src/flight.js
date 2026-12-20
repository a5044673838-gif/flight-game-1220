// flight.js — seaplane flight model: throttle, bank, pitch, stall, wind, damage.
export function newPlane(mission) {
  return {
    x: 0, z: -500, alt: 340, heading: 0, pitch: 0, bank: 0,
    speed: 118, throttle: 0.62, fuel: mission.fuel, battery: 100, hull: 100,
    vsi: 0, stall: false, inThermal: false, hurtCooldown: 0, prop: 0,
  };
}
export function stepFlight(p, input, mission, world, dt, time) {
  const turnAuthority = Math.min(1, p.speed / 95);
  const targetBank = input.roll * 52;
  p.bank += (targetBank - p.bank) * Math.min(1, dt * 4.2);
  p.heading = (p.heading + Math.sin(p.bank * Math.PI / 180) * 34 * turnAuthority * dt + 360) % 360;
  const targetPitch = input.pitch * 17;
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 3.4);
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (input.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  const boost = input.boost && p.battery > 1 ? 1 : 0;
  if (boost) p.battery = Math.max(0, p.battery - dt * 11);
  else p.battery = Math.min(100, p.battery + dt * 1.6);
  const thrust = p.throttle * 128 + boost * 42;
  const drag = 0.62 * p.speed + Math.abs(p.bank) * 0.22 + Math.max(0, p.pitch) * 1.15;
  p.speed += (thrust - drag * 0.62) * dt;
  p.speed -= Math.sin(p.pitch * Math.PI / 180) * 46 * dt;
  p.speed = Math.max(28, Math.min(238, p.speed));
  p.stall = p.speed < 66 && p.pitch > 4;
  let lift = Math.sin(p.pitch * Math.PI / 180) * p.speed * 0.92;
  if (p.stall) lift -= 58;
  p.inThermal = false;
  for (const t of world.thermals) {
    if (Math.hypot(p.x - t.x, p.z - t.z) < t.r && p.alt < 900) {
      lift += t.strength; p.inThermal = true;
      p.battery = Math.min(100, p.battery + dt * 9);
      p.fuel = Math.min(mission.fuel, p.fuel + dt * 0.55);
    }
  }
  p.vsi = lift;
  p.alt += lift * dt;
  const rad = p.heading * Math.PI / 180;
  const gust = Math.sin(time * 0.7 + p.z * 0.001) * mission.wind;
  p.x += (Math.sin(rad) * p.speed + gust) * dt;
  p.z += Math.cos(rad) * p.speed * dt;
  p.x = Math.max(-3400, Math.min(3400, p.x));
  p.fuel = Math.max(0, p.fuel - dt * (0.55 + p.throttle * 1.25));
  p.prop += dt * (6 + p.throttle * 34 + boost * 10);
  p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
  if (p.alt > 980) { p.alt = 980; p.vsi = Math.min(p.vsi, 0); }
  return { gust, boost: !!boost };
}
export function hurt(p, amount) {
  if (p.hurtCooldown > 0) return false;
  p.hull = Math.max(0, p.hull - amount);
  p.hurtCooldown = 1.4;
  p.speed = Math.max(52, p.speed - 16);
  return true;
}
export function compassPoint(heading) {
  const pts = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return pts[Math.round(((heading % 360) + 360) % 360 / 45) % 8];
}
