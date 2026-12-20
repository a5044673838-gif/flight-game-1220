// render.js — polar dawn scene: aurora sky, fjord terrain, seaplane, rings, HUD.
import { compassPoint } from "./flight.js";
import { relativeBearing } from "./world.js";
export const W = 1280, H = 720, HORIZON = 408;
function project(p, x, z, alt) {
  const dx = x - p.x, dz = z - p.z;
  const rad = p.heading * Math.PI / 180;
  const fwd = dx * Math.sin(rad) + dz * Math.cos(rad);
  const right = dx * Math.cos(rad) - dz * Math.sin(rad);
  if (fwd < 24) return null;
  const scale = 760 / fwd;
  return { x: W / 2 + right * scale, y: HORIZON - (alt - p.alt) * scale, scale, fwd, right };
}
function poly(c, pts, fill) {
  c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
  c.closePath(); c.fillStyle = fill; c.fill();
}
function drawSky(c, time, heading) {
  const g = c.createLinearGradient(0, 0, 0, HORIZON + 90);
  g.addColorStop(0, "#071a38"); g.addColorStop(0.42, "#123f63");
  g.addColorStop(0.72, "#2c7d8f"); g.addColorStop(0.92, "#e8a56b"); g.addColorStop(1, "#f7c98b");
  c.fillStyle = g; c.fillRect(0, 0, W, HORIZON + 90);
  for (let i = 0; i < 150; i++) {
    const sx = ((i * 173.3 - heading * 2.2) % W + W) % W;
    const sy = (i * 67.7) % 270;
    c.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
    c.fillStyle = "#eaf7ff"; c.fillRect(sx, sy, i % 9 ? 2 : 3, 2);
  }
  c.globalAlpha = 1;
  for (let band = 0; band < 3; band++) {
    c.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = 62 + band * 44 + Math.sin(x * 0.006 + time * 0.35 + band * 1.7) * 30 + Math.sin(x * 0.017 - time * 0.2) * 10;
      x === -40 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = 132 + band * 46 + Math.sin(x * 0.006 + time * 0.35 + band * 1.7) * 34;
      c.lineTo(x, y);
    }
    c.closePath();
    const ag = c.createLinearGradient(0, 30 + band * 40, 0, 210 + band * 40);
    ag.addColorStop(0, band ? "rgba(80,255,190,0.03)" : "rgba(90,255,200,0.30)");
    ag.addColorStop(0.55, "rgba(70,230,190,0.16)");
    ag.addColorStop(1, "rgba(150,90,255,0.02)");
    c.fillStyle = ag; c.fill();
  }
  const sunX = W * 0.78 - (heading % 90), sunY = HORIZON - 38;
  const sg = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  sg.addColorStop(0, "rgba(255,236,190,0.95)"); sg.addColorStop(0.18, "rgba(255,190,110,0.55)");
  sg.addColorStop(1, "rgba(255,160,80,0)");
  c.fillStyle = sg; c.fillRect(sunX - 160, sunY - 160, 320, 320);
  c.fillStyle = "#fff3cf"; c.beginPath(); c.arc(sunX, sunY, 24, 0, 6.29); c.fill();
}
function drawWater(c, p, time) {
  const g = c.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, "#7fb6bd"); g.addColorStop(0.16, "#2e7f95");
  g.addColorStop(0.55, "#14506e"); g.addColorStop(1, "#082f4c");
  c.fillStyle = g; c.fillRect(0, HORIZON, W, H - HORIZON);
  c.strokeStyle = "rgba(255,205,140,0.5)"; c.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 8 + i * i * 0.42;
    const wob = Math.sin(time * 1.4 + i * 1.7) * 22;
    c.beginPath(); c.moveTo(W * 0.70 + wob - i * 3, y); c.lineTo(W * 0.84 + wob + i * 4, y); c.stroke();
  }
  c.strokeStyle = "rgba(190,240,255,0.28)"; c.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const y = HORIZON + 14 + ((i * 47 + (p.z * 0.35) % 47) % 280);
    const x = (i * 211 + Math.sin(time + i) * 18) % W;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 42 + (y - HORIZON) * 0.22, y); c.stroke();
  }
}
function drawTerrain(c, p, world, time) {
  const far = [...world.peaks].sort((a, b) => b.z - a.z);
  for (const m of far) {
    const q = project(p, m.x, m.z, 0); if (!q || q.fwd > 9000) continue;
    const w = m.w * q.scale, h = m.h * q.scale;
    if (w < 8) continue;
    poly(c, [[q.x - w / 2, HORIZON + 6], [q.x - w * 0.18, HORIZON - h * 0.62], [q.x, HORIZON - h], [q.x + w * 0.24, HORIZON - h * 0.55], [q.x + w / 2, HORIZON + 6]], "#31597a");
    poly(c, [[q.x - w * 0.16, HORIZON - h * 0.72], [q.x, HORIZON - h], [q.x + w * 0.15, HORIZON - h * 0.7], [q.x + w * 0.04, HORIZON - h * 0.6], [q.x - w * 0.05, HORIZON - h * 0.66]], "#eef7fb");
  }
  const isles = [...world.islands].sort((a, b) => b.z - a.z);
  for (const isle of isles) {
    const q = project(p, isle.x, isle.z, 0); if (!q || q.fwd > 7600) continue;
    const w = isle.w * q.scale, h = Math.max(5, isle.h * q.scale);
    if (w < 14 || q.x < -w || q.x > W + w) continue;
    const baseY = Math.min(H - 96, HORIZON + 44 * q.scale + h * 0.15);
    poly(c, [[q.x - w / 2, baseY], [q.x - w * 0.28, baseY - h * 0.72], [q.x - w * 0.05, baseY - h], [q.x + w * 0.26, baseY - h * 0.66], [q.x + w / 2, baseY]], "#1d4d43");
    poly(c, [[q.x - w * 0.28, baseY - h * 0.72], [q.x - w * 0.05, baseY - h], [q.x + w * 0.16, baseY - h * 0.78], [q.x, baseY - h * 0.6]], isle.snow > 0.45 ? "#dfeef2" : "#2a6a55");
    c.fillStyle = "#123b31";
    for (let i = 0; i < isle.pine; i++) {
      const px = q.x - w * 0.36 + (i / Math.max(1, isle.pine - 1)) * w * 0.72;
      const ph = Math.max(4, h * 0.34);
      poly(c, [[px - ph * 0.24, baseY - h * 0.18], [px, baseY - h * 0.18 - ph], [px + ph * 0.24, baseY - h * 0.18]], "#0f3a2e");
    }
    c.fillStyle = "rgba(220,245,255,0.35)";
    c.fillRect(q.x - w / 2, baseY + 2, w, Math.max(2, h * 0.07));
  }
  for (const b of world.bergs) {
    const q = project(p, b.x, b.z, 0); if (!q || q.fwd > 5200) continue;
    const w = b.w * q.scale, h = b.h * q.scale; if (w < 8) continue;
    const y = Math.min(H - 100, HORIZON + 52 * q.scale);
    poly(c, [[q.x - w / 2, y], [q.x - w * 0.22, y - h], [q.x + w * 0.12, y - h * 0.78], [q.x + w / 2, y]], "#dff3fa");
    poly(c, [[q.x - w * 0.22, y - h], [q.x + w * 0.12, y - h * 0.78], [q.x + w * 0.3, y]], "#a9d4e6");
  }
  drawTownAndLighthouse(c, p, world, time);
}
function drawTownAndLighthouse(c, p, world, time) {
  const t = project(p, world.town.x, world.town.z, 0);
  if (t && t.fwd < 7000) {
    const s = Math.max(0.12, t.scale);
    const y = Math.min(H - 110, HORIZON + 40 * s);
    for (let i = 0; i < world.town.houses; i++) {
      const hx = t.x + ((i % 9) - 4) * 34 * s, hy = y - Math.floor(i / 9) * 22 * s;
      c.fillStyle = ["#8a4b3a", "#c7d3d8", "#5d7d8c", "#a86a4a"][i % 4];
      c.fillRect(hx, hy - 20 * s, 26 * s, 20 * s);
      poly(c, [[hx - 2 * s, hy - 20 * s], [hx + 13 * s, hy - 34 * s], [hx + 28 * s, hy - 20 * s]], "#e8f2f5");
      c.fillStyle = "#ffd977"; c.fillRect(hx + 8 * s, hy - 13 * s, 5 * s, 6 * s);
    }
  }
  const l = project(p, world.lighthouse.x, world.lighthouse.z, 0);
  if (l && l.fwd < 7000) {
    const s = Math.max(0.1, l.scale), y = Math.min(H - 108, HORIZON + 46 * s), h = 150 * s;
    poly(c, [[l.x - 18 * s, y], [l.x - 11 * s, y - h], [l.x + 11 * s, y - h], [l.x + 18 * s, y]], "#f2f5f6");
    c.fillStyle = "#c7433c";
    c.fillRect(l.x - 15 * s, y - h * 0.72, 30 * s, h * 0.18);
    c.fillRect(l.x - 17 * s, y - h * 0.36, 34 * s, h * 0.18);
    c.fillStyle = "#20303c"; c.fillRect(l.x - 13 * s, y - h - 16 * s, 26 * s, 16 * s);
    const beam = 0.5 + Math.sin(time * 1.6) * 0.5;
    const bg = c.createLinearGradient(l.x, y - h, l.x + 420 * s, y - h + 60 * s);
    bg.addColorStop(0, `rgba(255,240,170,${0.35 + beam * 0.3})`); bg.addColorStop(1, "rgba(255,240,170,0)");
    c.fillStyle = bg;
    poly(c, [[l.x, y - h - 8 * s], [l.x + 460 * s, y - h - 54 * s], [l.x + 460 * s, y - h + 66 * s]], bg);
    c.fillStyle = "#ffe98a"; c.beginPath(); c.arc(l.x, y - h - 8 * s, Math.max(3, 8 * s), 0, 6.29); c.fill();
  }
}
function labelPill(c, text, x, y, fontPx, fg) {
  c.font = `800 ${fontPx}px system-ui`; c.textAlign = "center";
  const w = c.measureText(text).width + 22;
  c.fillStyle = "rgba(5,28,44,0.78)";
  c.beginPath(); c.roundRect(x - w / 2, y - fontPx - 7, w, fontPx + 14, 9); c.fill();
  c.strokeStyle = "rgba(140,255,220,0.55)"; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = fg; c.fillText(text, x, y);
}
function drawThermals(c, p, world, time, quiet) {
  for (const t of world.thermals) {
    const base = project(p, t.x, t.z, 0), topQ = project(p, t.x, t.z, 820);
    if (!base || !topQ || base.fwd > 5200) continue;
    const bot = Math.min(600, base.y), top = Math.max(96, topQ.y);
    if (bot - top < 40) continue;
    const w = Math.max(18, 132 * base.scale);
    c.save();
    // faint rising streaks tie the column to the water surface
    c.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      const off = i / 3 * w * 0.72;
      const sway = Math.sin(time * 1.6 + i * 1.3) * 7 * base.scale;
      c.strokeStyle = i % 2 ? "rgba(140,255,220,0.20)" : "rgba(255,225,150,0.16)";
      c.lineWidth = Math.max(1.5, 3.2 * base.scale);
      c.setLineDash([16, 30]);
      c.lineDashOffset = -time * 70 - Math.abs(i) * 13;
      c.beginPath();
      c.moveTo(base.x + off, bot);
      c.quadraticCurveTo(base.x + off * 1.12 + sway, (bot + top) / 2, base.x + off * 1.3 + sway * 1.6, top);
      c.stroke();
    }
    c.setLineDash([]);
    // stacked, smaller rising rings + chevrons inside the column
    for (let i = 0; i < 7; i++) {
      const frac = ((time * 0.14 + i / 7) % 1);
      const yy = bot - frac * (bot - top);
      const rx = w * (0.30 + 0.34 * frac);
      const cx = base.x + Math.sin(time * 2 + i * 1.7) * 6 * base.scale;
      c.globalAlpha = 0.34 * (1 - frac * 0.55);
      c.strokeStyle = i % 2 ? "rgba(140,255,220,0.85)" : "rgba(255,225,150,0.85)";
      c.lineWidth = Math.max(1.6, 3.4 * base.scale);
      c.beginPath(); c.ellipse(cx, yy, rx, rx * 0.17, 0, 0.2, 5.9); c.stroke();
      c.globalAlpha = 0.5 * (1 - frac * 0.5);
      c.beginPath();
      c.moveTo(cx - rx * 0.42, yy + 9 * base.scale);
      c.lineTo(cx, yy - 7 * base.scale);
      c.lineTo(cx + rx * 0.42, yy + 9 * base.scale);
      c.stroke();
    }
    // rising motes
    c.globalAlpha = 0.55; c.fillStyle = "#d8fff2";
    for (let i = 0; i < 14; i++) {
      const frac = ((time * 0.22 + i * 0.173) % 1);
      const mx = base.x + Math.sin(i * 2.39 + time) * w * 0.55;
      c.beginPath(); c.arc(mx, bot - frac * (bot - top), Math.max(1.4, 2.6 * base.scale), 0, 6.29); c.fill();
    }
    c.restore();
    if (!quiet && base.fwd < 4000)
      labelPill(c, "THERMAL", base.x, Math.max(140, top - 14), Math.max(13, Math.min(21, 22 * base.scale)), "#b8ffe9");
  }
}
function drawRing(c, p, ring, active, time, quiet) {
  const q = project(p, ring.x, ring.z, ring.alt); if (!q || q.fwd > 6500) return null;
  const r = Math.max(12, ring.r * q.scale * (active ? 2.6 : 2.1));
  const squash = 0.92;
  c.save();
  c.shadowColor = active ? "#ffd94d" : "#39d5c0"; c.shadowBlur = active ? 34 : 16;
  c.strokeStyle = ring.done ? "rgba(120,255,190,0.55)" : active ? "#ffd94d" : "rgba(90,230,210,0.8)";
  c.lineWidth = Math.max(4, 11 * q.scale);
  c.beginPath(); c.ellipse(q.x, q.y, r, r * squash, 0, 0, 6.29); c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = Math.max(1.5, 3 * q.scale);
  c.beginPath(); c.ellipse(q.x, q.y, r * 0.9, r * squash * 0.9, 0, 0, 6.29); c.stroke();
  c.shadowBlur = 0;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283 + time * (active ? 0.9 : 0.3);
    const bx = q.x + Math.cos(a) * r, by = q.y + Math.sin(a) * r * squash;
    c.fillStyle = i % 2 ? "#fff2b0" : "#5ff2d2";
    c.beginPath(); c.arc(bx, by, Math.max(2.5, 6 * q.scale), 0, 6.29); c.fill();
  }
  c.restore();
  if (!quiet)
    labelPill(c, ring.label, q.x, q.y - r * squash - 14,
      Math.max(15, Math.min(30, 28 * q.scale)), active ? "#ffe98a" : "#b8fff2");
  return q;
}
function drawHazards(c, p, world, time) {
  for (const t of world.turbines) {
    const q = project(p, t.x, t.z, 0); if (!q || q.fwd > 5200) continue;
    const s = q.scale, y = Math.min(H - 100, HORIZON + 48 * s), topY = y - t.alt * s;
    c.strokeStyle = "#e8f2f5"; c.lineWidth = Math.max(2, 7 * s);
    c.beginPath(); c.moveTo(q.x, y); c.lineTo(q.x, topY); c.stroke();
    c.save(); c.translate(q.x, topY); c.rotate(time * 1.8 + t.phase);
    c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(2, 6 * s);
    for (let i = 0; i < 3; i++) {
      c.rotate(2.094); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -92 * s); c.stroke();
    }
    c.restore();
    c.fillStyle = "#ff5a4d"; c.beginPath(); c.arc(q.x, topY, Math.max(2, 5 * s), 0, 6.29); c.fill();
  }
  for (const b of world.birds) {
    const bx = b.x + Math.sin(time * 0.4 + b.phase) * 90;
    const q = project(p, bx, b.z, b.alt + Math.sin(time * 2 + b.phase) * 12);
    if (!q || q.fwd > 3600) continue;
    c.strokeStyle = "#17303f"; c.lineWidth = Math.max(2, 4 * q.scale);
    for (let i = 0; i < 7; i++) {
      const ox = (i % 4 - 1.5) * 34 * q.scale, oy = Math.floor(i / 4) * 20 * q.scale;
      const flap = Math.sin(time * 9 + b.phase + i) * 10 * q.scale;
      c.beginPath();
      c.moveTo(q.x + ox - 16 * q.scale, q.y + oy + flap);
      c.quadraticCurveTo(q.x + ox, q.y + oy - 8 * q.scale, q.x + ox + 16 * q.scale, q.y + oy + flap);
      c.stroke();
    }
  }
}
function drawStrip(c, p, world, active, time, quiet) {
  const s = world.strip;
  const half = s.width * 0.66;
  // Surface point in true ground perspective; y clamped at the panel edge.
  const surf = (wx, wz) => {
    const q = project(p, wx, wz, 0);
    return q && q.fwd >= 240 ? { x: q.x, y: Math.min(604, q.y), scale: q.scale, fwd: q.fwd } : null;
  };
  // Lead-in approach lane (-420..0) plus the strip itself, segment by segment,
  // so the lit lane converges from the bottom of the frame to the horizon.
  const stations = [];
  for (let dz = -420; dz <= s.length; dz += 140) stations.push(dz);
  for (let i = 0; i + 1 < stations.length; i++) {
    const z0 = s.z + stations[i], z1 = s.z + stations[i + 1];
    const a = surf(s.x - half, z0), b = surf(s.x + half, z0);
    const d = surf(s.x + half, z1), e = surf(s.x - half, z1);
    if (!a || !b || !d || !e) continue;
    const onStrip = stations[i] >= 0;
    poly(c, [[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]],
      active ? (onStrip ? "rgba(23,110,112,0.88)" : "rgba(23,110,112,0.42)")
             : "rgba(21,94,99,0.45)");
    // centreline dash on the strip proper
    if (onStrip && i % 2 === 0) {
      const c0 = surf(s.x - 7, z0 + 18), c1 = surf(s.x + 7, z0 + 18);
      const c2 = surf(s.x + 7, z1 - 18), c3 = surf(s.x - 7, z1 - 18);
      if (c0 && c1 && c2 && c3)
        poly(c, [[c0.x, c0.y], [c1.x, c1.y], [c2.x, c2.y], [c3.x, c3.y]],
          active ? "rgba(255,233,138,0.9)" : "rgba(255,255,255,0.55)");
    }
  }
  // Glowing buoy rows down both edges, pulsing toward the threshold when active.
  for (let i = 0; i < stations.length; i++) {
    const wz = s.z + stations[i];
    for (const side of [-1, 1]) {
      const q = surf(s.x + side * half, wz);
      if (!q || q.x < -40 || q.x > W + 40) continue;
      const pulse = active ? 0.72 + 0.28 * Math.sin(time * 5 - i * 0.9) : 0.55;
      const r = Math.max(2.5, Math.min(13, 7.5 * q.scale));
      c.save();
      c.shadowColor = "#ffd94d"; c.shadowBlur = active ? 22 * pulse : 8;
      c.fillStyle = stations[i] === 0 ? "#ffffff" : (i % 2 ? "#ffd94d" : "#fff2b0");
      c.globalAlpha = pulse;
      c.beginPath(); c.arc(q.x, q.y, r, 0, 6.29); c.fill();
      c.restore();
      c.fillStyle = "#c7433c";
      c.beginPath(); c.arc(q.x, q.y, r * 0.38, 0, 6.29); c.fill();
    }
  }
  // Threshold bar + chevrons at the near end of the strip.
  const t0 = surf(s.x - half, s.z), t1 = surf(s.x + half, s.z);
  if (t0 && t1) {
    c.strokeStyle = active ? "#ffffff" : "rgba(220,245,255,0.7)";
    c.lineWidth = Math.max(3, Math.min(10, 8 * t0.scale)); c.lineCap = "round";
    c.beginPath(); c.moveTo(t0.x, t0.y); c.lineTo(t1.x, t1.y); c.stroke();
    c.strokeStyle = "#ffd94d"; c.lineWidth = Math.max(2, Math.min(6, 5 * t0.scale));
    for (const f of [0.28, 0.5, 0.72]) {
      const cx = t0.x + (t1.x - t0.x) * f, cy = t0.y + (t1.y - t0.y) * f;
      const cw = 16 * t0.scale;
      c.beginPath();
      c.moveTo(cx - cw, cy + 10 * t0.scale); c.lineTo(cx, cy - 8 * t0.scale);
      c.lineTo(cx + cw, cy + 10 * t0.scale); c.stroke();
    }
  }
  const far = project(p, s.x, s.z + s.length, 150);
  if (far && !quiet && far.fwd < 6500)
    labelPill(c, active ? "LAND HERE" : "WATER STRIP", far.x - 108,
      Math.max(140, far.y), 21, "#ffe98a");
}
export function drawPlane(c, p, time, scale = 1) {
  // Chase view from behind and slightly above: the nose is a distant point
  // up-screen toward the horizon, the wing spans the frame with dihedral,
  // and the tailplane/fin/floats sit near the bottom, closest to camera.
  c.save();
  c.translate(W / 2, 484);
  c.rotate(-p.bank * Math.PI / 180 * 0.72);
  c.scale(scale, scale);
  c.fillStyle = "rgba(0,20,35,0.24)";
  c.beginPath(); c.ellipse(0, 124, 196, 19, 0, 0, 6.29); c.fill();
  // floats: long tapered pontoons pointing away, hung below the wing
  for (const sx of [-108, 108]) {
    c.strokeStyle = "#31505e"; c.lineWidth = 7; c.lineCap = "round";
    c.beginPath(); c.moveTo(sx * 0.5, 6); c.lineTo(sx, 56); c.stroke();
    c.beginPath(); c.moveTo(sx * 0.28, 36); c.lineTo(sx, 74); c.stroke();
    c.beginPath(); c.moveTo(sx * 0.72, 14); c.lineTo(sx, 56); c.stroke();
    const fg = c.createLinearGradient(sx - 17, 0, sx + 17, 0);
    fg.addColorStop(0, "#0b5d72"); fg.addColorStop(0.45, "#f4f8f8");
    fg.addColorStop(0.72, "#1593a3"); fg.addColorStop(1, "#0b5d72");
    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(sx, 26);
    c.bezierCurveTo(sx + 16, 44, sx + 17, 78, sx + 12, 106);
    c.bezierCurveTo(sx + 8, 120, sx - 8, 120, sx - 12, 106);
    c.bezierCurveTo(sx - 17, 78, sx - 16, 44, sx, 26);
    c.fill();
    c.fillStyle = "#ffd94d"; c.fillRect(sx - 3, 46, 6, 56);
    c.fillStyle = "rgba(11,93,114,0.85)"; c.fillRect(sx - 14, 88, 28, 7);
  }
  // horizontal tailplane near the bottom of the fuselage (closest to camera)
  poly(c, [[-140, 72], [-32, 60], [32, 60], [140, 72], [124, 94], [30, 88], [-30, 88], [-124, 94]], "#0d7285");
  poly(c, [[-140, 72], [-104, 67], [-100, 90], [-124, 94]], "#f7fbfb");
  poly(c, [[140, 72], [104, 67], [100, 90], [124, 94]], "#f7fbfb");
  c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-118, 84); c.lineTo(-34, 78); c.moveTo(34, 78); c.lineTo(118, 84); c.stroke();
  c.fillStyle = "#ffffff"; c.font = "800 15px system-ui"; c.textAlign = "center";
  c.fillText("AS-1", 72, 85);
  // main wing: wide span, tips raised (dihedral), chord tapering to the tips
  const wg = c.createLinearGradient(-288, 0, 288, 0);
  wg.addColorStop(0, "#0d7285"); wg.addColorStop(0.5, "#25b6bd"); wg.addColorStop(1, "#0d7285");
  poly(c, [[-288, -38], [-48, -24], [48, -24], [288, -38], [272, -6], [54, 24], [-54, 24], [-272, -6]], wg);
  poly(c, [[-288, -38], [-232, -34], [-228, -12], [-272, -6]], "#f7fbfb");
  poly(c, [[288, -38], [232, -34], [228, -12], [272, -6]], "#f7fbfb");
  c.strokeStyle = "rgba(6,60,80,0.4)"; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-226, -13); c.lineTo(-58, 14); c.moveTo(58, 14); c.lineTo(226, -13);
  c.moveTo(-150, -28); c.lineTo(-146, 6); c.moveTo(150, -28); c.lineTo(146, 6);
  c.stroke();
  c.save();
  c.shadowBlur = 14;
  c.shadowColor = "#ff5a4d"; c.fillStyle = "#ff5a4d";
  c.beginPath(); c.arc(-284, -22, 7, 0, 6.29); c.fill();
  c.shadowColor = "#39ff9a"; c.fillStyle = "#39ff9a";
  c.beginPath(); c.arc(284, -22, 7, 0, 6.29); c.fill();
  c.restore();
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.font = "800 18px system-ui"; c.textAlign = "center";
  c.fillText("SURVEY", -166, -4); c.fillText("AURORA", 166, -4);
  // fuselage: narrow, elongated, perspective-tapered to the nose point
  const bg = c.createLinearGradient(-38, 0, 38, 0);
  bg.addColorStop(0, "#0b6378"); bg.addColorStop(0.34, "#eef8f8");
  bg.addColorStop(0.55, "#ffffff"); bg.addColorStop(0.78, "#bfe6e8"); bg.addColorStop(1, "#0b6378");
  c.fillStyle = bg;
  c.beginPath();
  c.moveTo(0, -158);
  c.bezierCurveTo(13, -140, 20, -112, 27, -82);
  c.bezierCurveTo(35, -48, 38, -12, 36, 22);
  c.bezierCurveTo(34, 56, 28, 86, 16, 100);
  c.bezierCurveTo(8, 108, -8, 108, -16, 100);
  c.bezierCurveTo(-28, 86, -34, 56, -36, 22);
  c.bezierCurveTo(-38, -12, -35, -48, -27, -82);
  c.bezierCurveTo(-20, -112, -13, -140, 0, -158);
  c.fill();
  c.strokeStyle = "rgba(11,99,120,0.55)"; c.lineWidth = 2; c.stroke();
  // cheatline stripes following the taper
  poly(c, [[-36, 24], [36, 24], [34, 42], [-34, 42]], "#1593a3");
  poly(c, [[-34, 42], [34, 42], [33, 49], [-33, 49]], "#ffd94d");
  // dorsal spine from canopy back to the fin
  c.strokeStyle = "rgba(11,99,120,0.4)"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 34); c.stroke();
  // canopy: small, forward of the wing
  const cg = c.createLinearGradient(-20, -106, 20, -40);
  cg.addColorStop(0, "#bdefff"); cg.addColorStop(0.5, "#2d7fa8"); cg.addColorStop(1, "#123d5c");
  c.fillStyle = cg;
  c.beginPath(); c.ellipse(0, -74, 20, 33, 0, 0, 6.29); c.fill();
  c.strokeStyle = "#eaf7fa"; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(-19, -74); c.lineTo(19, -74); c.stroke();
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.beginPath(); c.ellipse(-7, -88, 6, 14, -0.4, 0, 6.29); c.fill();
  // engine cowling at the distant nose
  c.fillStyle = "#0d7285";
  c.beginPath(); c.ellipse(0, -142, 17, 15, 0, 0, 6.29); c.fill();
  c.fillStyle = "#ffd94d"; c.fillRect(-16, -136, 32, 5);
  // vertical fin: blade rising toward the camera over the tail
  poly(c, [[-8, 98], [0, 30], [9, 98]], "#0b6378");
  poly(c, [[-3.5, 58], [0, 30], [4, 58]], "#ffd94d");
  c.fillStyle = "#ffffff"; c.beginPath(); c.arc(0, 76, 4.5, 0, 6.29); c.fill();
  // prop blur ellipse at the nose point
  c.save(); c.translate(0, -160);
  c.fillStyle = "rgba(230,245,255,0.20)";
  c.beginPath(); c.ellipse(0, 0, 76, 11, Math.sin(p.prop) * 0.14, 0, 6.29); c.fill();
  c.strokeStyle = "rgba(230,245,255,0.4)"; c.lineWidth = 2;
  c.beginPath(); c.ellipse(0, 0, 76, 11, 0, 0, 6.29); c.stroke();
  c.strokeStyle = "rgba(40,60,75,0.8)"; c.lineWidth = 7; c.lineCap = "round";
  const a = p.prop;
  c.beginPath(); c.moveTo(Math.cos(a) * -68, Math.sin(a) * 9); c.lineTo(Math.cos(a) * 68, Math.sin(a) * -9); c.stroke();
  poly(c, [[0, -15], [-7, 5], [7, 5]], "#ffd94d");
  c.restore();
  c.restore();
}
function gauge(c, x, y, r, label, value, min, max, unit, color) {
  c.save(); c.translate(x, y);
  c.fillStyle = "#0c2233"; c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.fill();
  c.strokeStyle = "#6fd8d2"; c.lineWidth = 3; c.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    c.strokeStyle = i % 5 ? "#9fd8e8" : "#ffffff"; c.lineWidth = i % 5 ? 2 : 3;
    c.beginPath();
    c.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
    c.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)); c.stroke();
  }
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  c.strokeStyle = color; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(na) * (r - 13), Math.sin(na) * (r - 13)); c.stroke();
  c.fillStyle = "#ffd94d"; c.beginPath(); c.arc(0, 0, 5, 0, 6.29); c.fill();
  c.fillStyle = "#dff6ff"; c.font = "800 13px system-ui"; c.textAlign = "center";
  c.fillText(label, 0, r - 15);
  c.font = "800 17px system-ui"; c.fillText(Math.round(value) + unit, 0, 24);
  c.restore();
}
function bar(c, x, y, w, label, frac, color) {
  c.fillStyle = "#dff6ff"; c.font = "800 14px system-ui"; c.textAlign = "left";
  c.fillText(label, x, y - 5);
  c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(x, y, w, 13);
  c.fillStyle = frac < 0.25 ? "#ff5a4d" : color;
  c.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 13);
  c.strokeStyle = "rgba(220,250,255,0.7)"; c.lineWidth = 1; c.strokeRect(x, y, w, 13);
}
function drawRouteMap(c, state) {
  // Small chart inset: coast line, rings done/next/ahead, thermals, strip, plane.
  const x0 = 16, y0 = 386, w = 196, h = 196;
  c.fillStyle = "rgba(5,28,44,0.78)"; c.fillRect(x0, y0, w, h);
  c.strokeStyle = "#6fd8d2"; c.lineWidth = 2; c.strokeRect(x0, y0, w, h);
  c.fillStyle = "#b8fff2"; c.font = "800 13px system-ui"; c.textAlign = "left";
  c.fillText("SURVEY CHART", x0 + 10, y0 + 20);
  const rings = state.world.rings;
  const maxZ = state.world.strip.z + state.world.strip.length;
  const mx = (wx) => x0 + w / 2 + wx / 3600 * (w / 2 - 12);
  const mz = (wz) => y0 + h - 14 - (wz + 700) / (maxZ + 700) * (h - 44);
  c.strokeStyle = "rgba(140,220,235,0.55)"; c.lineWidth = 7;
  c.beginPath(); c.moveTo(mx(-420), mz(-700));
  c.bezierCurveTo(mx(-900), mz(maxZ * 0.35), mx(500), mz(maxZ * 0.62), mx(-300), mz(maxZ));
  c.stroke();
  for (const t of state.world.thermals) {
    c.strokeStyle = "#5ff2d2"; c.lineWidth = 2;
    c.beginPath(); c.arc(mx(t.x), mz(t.z), 7, 0, 6.29); c.stroke();
  }
  rings.forEach((ring, i) => {
    c.fillStyle = ring.done ? "#39ff9a" : i === state.ringIndex ? "#ffd94d" : "#7ec8dc";
    c.beginPath(); c.arc(mx(ring.x), mz(ring.z), i === state.ringIndex ? 6 : 4, 0, 6.29); c.fill();
  });
  const s = state.world.strip;
  c.fillStyle = state.phase === "land" ? "#ffd94d" : "#dff6ff";
  c.fillRect(mx(s.x) - 3, mz(s.z + s.length), 6, Math.max(8, mz(s.z) - mz(s.z + s.length)));
  const p = state.plane;
  c.save(); c.translate(mx(p.x), mz(p.z)); c.rotate(p.heading * Math.PI / 180);
  poly(c, [[0, -9], [6, 7], [0, 3], [-6, 7]], "#ffffff");
  c.restore();
}
export function drawHud(c, state) {
  const p = state.plane, m = state.mission;
  // compass strip
  c.fillStyle = "rgba(5,25,40,0.72)"; c.fillRect(390, 14, 500, 44);
  c.strokeStyle = "#6fd8d2"; c.lineWidth = 2; c.strokeRect(390, 14, 500, 44);
  c.textAlign = "center";
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(p.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = 640 + (d - (p.heading % 15)) * 3.6;
    c.fillStyle = hdg % 90 === 0 ? "#ffd94d" : "#dff6ff";
    c.font = hdg % 90 === 0 ? "800 19px system-ui" : "700 14px system-ui";
    c.fillText(hdg % 90 === 0 ? compassPoint(hdg) : String(hdg).padStart(3, "0"), x, 42);
    c.fillRect(x - 1, 47, 2, 7);
  }
  c.fillStyle = "#ffd94d";
  poly(c, [[640, 58], [630, 70], [650, 70]], "#ffd94d");
  // top-left mission / score, top-right timer
  c.fillStyle = "rgba(5,25,40,0.72)"; c.fillRect(16, 14, 330, 92);
  c.strokeStyle = "#6fd8d2"; c.strokeRect(16, 14, 330, 92);
  c.textAlign = "left"; c.fillStyle = "#ffffff"; c.font = "800 23px system-ui";
  c.fillText(m.name.toUpperCase(), 30, 44);
  c.fillStyle = "#ffe98a"; c.font = "800 20px system-ui";
  c.fillText("RINGS " + state.ringIndex + "/" + m.rings + "   SCORE " + state.score, 30, 74);
  c.fillStyle = "#b8fff2"; c.font = "700 16px system-ui";
  c.fillText(state.phase === "land" ? "FINAL: LAND ON THE LIT STRIP" : "NEXT RING IN ORDER", 30, 97);
  c.fillStyle = "rgba(5,25,40,0.72)"; c.fillRect(934, 14, 330, 92);
  c.strokeStyle = "#6fd8d2"; c.strokeRect(934, 14, 330, 92);
  const t = Math.max(0, state.timeLeft);
  c.fillStyle = t < 30 ? "#ff8a7a" : "#ffffff"; c.font = "800 30px system-ui"; c.textAlign = "right";
  c.fillText(Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0"), 1248, 52);
  c.fillStyle = "#b8fff2"; c.font = "700 16px system-ui";
  c.fillText("WIND " + Math.round(state.gust || 0) + " kt   " + (state.muted ? "MUTED" : "SOUND ON"), 1248, 80);
  c.fillText(p.inThermal ? "THERMAL LIFT +" : p.stall ? "STALL — NOSE DOWN" : "AIR SMOOTH", 1248, 100);
  // next target box
  const target = state.target;
  if (target) {
    const rel = relativeBearing(p, target);
    c.fillStyle = "rgba(5,25,40,0.78)"; c.fillRect(452, 72, 376, 54);
    c.strokeStyle = "#ffd94d"; c.strokeRect(452, 72, 376, 54);
    c.textAlign = "center"; c.fillStyle = "#ffe98a"; c.font = "800 22px system-ui";
    c.fillText("NEXT " + target.label + "  " + Math.round(rel.dist) + " m  BRG " +
      String(Math.round(rel.bearing)).padStart(3, "0") + "°", 640, 98);
    c.fillStyle = "#dff6ff"; c.font = "700 15px system-ui";
    c.fillText(rel.rel > 12 ? "TURN RIGHT >>>" : rel.rel < -12 ? "<<< TURN LEFT" : "ON COURSE — FLY THROUGH", 640, 118);
  }
  drawRouteMap(c, state);
  // instrument panel
  const pg = c.createLinearGradient(0, 596, 0, 720);
  pg.addColorStop(0, "rgba(10,38,56,0.94)"); pg.addColorStop(1, "rgba(4,18,30,0.97)");
  c.fillStyle = pg; c.fillRect(0, 596, W, 124);
  c.fillStyle = "#2b7d96"; c.fillRect(0, 596, W, 4);
  gauge(c, 92, 658, 50, "ALT ft", p.alt * 3.2, 0, 3200, "", "#7ee7d2");
  gauge(c, 212, 658, 50, "SPD kt", p.speed, 0, 240, "", "#ffd94d");
  gauge(c, 332, 658, 50, "HDG", p.heading, 0, 360, "°", "#ff9d6b");
  gauge(c, 452, 658, 50, "VSI", p.vsi * 22, -1200, 1200, "", "#9be15d");
  c.textAlign = "left";
  c.fillStyle = "#ffffff"; c.font = "800 31px system-ui";
  c.fillText("ALT " + Math.round(p.alt * 3.2) + " ft", 532, 642);
  c.fillText("SPD " + Math.round(p.speed) + " kt", 532, 680);
  c.fillStyle = "#ffe98a";
  c.fillText("HDG " + String(Math.round(p.heading)).padStart(3, "0") + "° " + compassPoint(p.heading), 790, 642);
  c.fillStyle = "#b8fff2"; c.font = "800 22px system-ui";
  c.fillText("THR " + Math.round(p.throttle * 100) + "%" + (state.boost ? "  BOOST" : ""), 790, 680);
  bar(c, 1036, 628, 210, "FUEL", p.fuel / m.fuel, "#ffd94d");
  bar(c, 1036, 662, 210, "HULL", p.hull / 100, "#39d5c0");
  bar(c, 1036, 696, 210, "BATTERY", p.battery / 100, "#9be15d");
  if (state.popup && state.mode !== "title") {
    c.globalAlpha = Math.min(1, state.popup.t);
    c.textAlign = "center"; c.fillStyle = "#ffe98a";
    c.font = "900 44px system-ui";
    c.fillText(state.popup.text, 640, 238);
    c.globalAlpha = 1;
  }
  if (p.hurtCooldown > 1.1) {
    c.fillStyle = "rgba(255,60,40,0.16)"; c.fillRect(0, 0, W, H);
  }
}
export function drawScene(c, state) {
  const p = state.plane, time = state.time;
  // On the title screen the overlay owns the frame: world labels stay hidden
  // so they cannot collide with the compass strip or mission cards.
  const quiet = state.mode === "title";
  drawSky(c, time, p.heading);
  drawWater(c, p, time);
  drawTerrain(c, p, state.world, time);
  drawStrip(c, p, state.world, state.phase === "land", time, quiet);
  drawThermals(c, p, state.world, time, quiet);
  state.world.rings.forEach((ring, i) => drawRing(c, p, ring, i === state.ringIndex && state.phase === "rings", time, quiet));
  drawHazards(c, p, state.world, time);
  drawPlane(c, p, time, 0.92);
  drawHud(c, state);
}
function panel(c, x, y, w, h) {
  c.fillStyle = "rgba(5,28,44,0.88)"; c.fillRect(x, y, w, h);
  c.strokeStyle = "#6fd8d2"; c.lineWidth = 2; c.strokeRect(x, y, w, h);
}
export function drawTitle(c, state) {
  drawScene(c, state);
  c.fillStyle = "rgba(3,16,30,0.42)"; c.fillRect(0, 0, W, 596);
  c.textAlign = "center";
  c.fillStyle = "#ffffff"; c.font = "900 86px system-ui";
  c.shadowColor = "#39d5c0"; c.shadowBlur = 26;
  c.fillText("AURORA SURVEY", 640, 150);
  c.shadowBlur = 0;
  c.fillStyle = "#ffe98a"; c.font = "800 27px system-ui";
  c.fillText("Map the polar coast by seaplane — rings, thermals, one lit strip home", 640, 192);
  state.missions.forEach((m, i) => {
    const x = 172 + i * 322, y = 248;
    panel(c, x, y, 292, 188);
    if (state.selected === i) { c.strokeStyle = "#ffd94d"; c.lineWidth = 4; c.strokeRect(x, y, 292, 188); }
    c.fillStyle = "#7ee7d2"; c.font = "800 19px system-ui";
    c.fillText("MISSION " + m.id, x + 146, y + 38);
    c.fillStyle = "#ffffff"; c.font = "900 31px system-ui";
    c.fillText(m.name, x + 146, y + 76);
    c.fillStyle = "#dff6ff"; c.font = "600 17px system-ui";
    wrapText(c, m.blurb, x + 146, y + 108, 252, 22);
    c.fillStyle = "#ffe98a"; c.font = "800 17px system-ui";
    c.fillText(m.rings + " rings · wind " + m.wind + " kt", x + 146, y + 168);
  });
  c.fillStyle = "#ffffff"; c.font = "800 24px system-ui";
  c.fillText("Press 1 / 2 / 3 or click a mission — Enter to take off", 640, 492);
  c.fillStyle = "#b8fff2"; c.font = "700 19px system-ui";
  c.fillText("Arrows / WASD fly · Shift/Ctrl throttle · Space boost · P pause · H help · M mute · R restart", 640, 528);
}
function wrapText(c, text, x, y, maxW, lineH) {
  const words = text.split(" "); let line = "", yy = y;
  for (const word of words) {
    if (c.measureText(line + word).width > maxW && line) { c.fillText(line.trim(), x, yy); yy += lineH; line = ""; }
    line += word + " ";
  }
  if (line.trim()) c.fillText(line.trim(), x, yy);
}
export function drawOverlay(c, state) {
  if (state.mode === "paused" || state.mode === "help") {
    c.fillStyle = "rgba(3,16,30,0.66)"; c.fillRect(0, 0, W, 596);
    panel(c, 340, 120, 600, 380);
    c.textAlign = "center"; c.fillStyle = "#ffffff"; c.font = "900 46px system-ui";
    c.fillText(state.mode === "paused" ? "PAUSED" : "HOW TO FLY", 640, 182);
    c.font = "600 21px system-ui"; c.fillStyle = "#dff6ff";
    const lines = [
      "Left/Right or A/D — bank and turn",
      "Up/Down or W/S — climb and descend",
      "Shift / Ctrl — throttle up / down",
      "Space — battery boost (thermals recharge)",
      "Fly rings in order, ride spiral thermals,",
      "dodge turbines, birds and iceberg masts.",
      "After the last ring, land slow and low",
      "on the lit water strip. Watch fuel + hull.",
      "P resume · H help · M mute · R restart",
    ];
    lines.forEach((line, i) => c.fillText(line, 640, 232 + i * 30));
  }
  if (state.mode === "won" || state.mode === "lost") {
    c.fillStyle = "rgba(3,16,30,0.55)"; c.fillRect(0, 0, W, 596);
    panel(c, 330, 150, 620, 330);
    c.textAlign = "center";
    c.fillStyle = state.mode === "won" ? "#9be15d" : "#ff8a7a";
    c.font = "900 58px system-ui";
    c.fillText(state.mode === "won" ? "SURVEY COMPLETE" : "SURVEY LOST", 640, 232);
    c.fillStyle = "#ffffff"; c.font = "700 24px system-ui";
    wrapText(c, state.endReason, 640, 282, 520, 32);
    c.fillStyle = "#ffe98a"; c.font = "900 34px system-ui";
    c.fillText("SCORE " + state.score, 640, 372);
    c.fillStyle = "#dff6ff"; c.font = "700 20px system-ui";
    c.fillText("Rings " + state.ringIndex + "/" + state.mission.rings +
      " · Hull " + Math.round(state.plane.hull) + "% · Fuel " + Math.round(state.plane.fuel) + "%", 640, 410);
    c.fillText("Enter — fly again · Esc — mission select", 640, 448);
  }
}
