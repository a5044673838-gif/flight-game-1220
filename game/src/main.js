// main.js — game loop, input, missions, ring/thermal/hazard rules, shot scenes.
import { MISSIONS, buildWorld } from "./world.js";
import { newPlane, stepFlight, hurt } from "./flight.js";
import { SurveyAudio } from "./audio.js";
import { drawScene, drawTitle, drawOverlay } from "./render.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const audio = new SurveyAudio();
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  mode: "title", phase: "rings", missions: MISSIONS, selected: 0,
  mission: MISSIONS[0], world: buildWorld(MISSIONS[0]),
  plane: newPlane(MISSIONS[0]), ringIndex: 0, score: 0,
  time: 8, timeLeft: MISSIONS[0].seconds, popup: null, endReason: "",
  gust: 0, boost: false, muted: false, target: null, frozen: false,
  thermalSoundAt: 0,
};
const keys = new Set();
let mouse = null;

function refreshTarget() {
  if (state.phase === "rings") {
    const r = state.world.rings[state.ringIndex];
    state.target = r ? { ...r, label: r.label } : null;
  } else {
    state.target = { ...state.world.strip, alt: 80, label: "STRIP" };
  }
}
function startMission(index) {
  state.selected = index;
  state.mission = MISSIONS[index];
  state.world = buildWorld(state.mission);
  state.plane = newPlane(state.mission);
  state.mode = "flying"; state.phase = "rings";
  state.ringIndex = 0; state.score = 0; state.combo = 0;
  state.timeLeft = state.mission.seconds; state.popup = null; state.endReason = "";
  refreshTarget();
  audio.ensure();
}
function showPopup(text) { state.popup = { text, t: 2.2 }; }
function endGame(won, reason) {
  state.mode = won ? "won" : "lost";
  state.endReason = reason;
  if (won) {
    state.score += Math.round(state.timeLeft) * 5 + Math.round(state.plane.hull) * 4 +
      Math.round(state.plane.fuel) * 3;
    audio.win();
  } else audio.lose();
}
function checkRings() {
  if (state.phase !== "rings") return;
  const ring = state.world.rings[state.ringIndex];
  if (!ring) return;
  const p = state.plane;
  const d = Math.hypot(p.x - ring.x, p.z - ring.z, (p.alt - ring.alt) * 1.15);
  if (d < ring.r + 26) {
    ring.done = true;
    state.ringIndex += 1;
    const centred = d < ring.r * 0.45;
    state.combo = centred ? (state.combo || 0) + 1 : 0;
    const gained = (centred ? 300 : 180) + (state.combo > 1 ? (state.combo - 1) * 60 : 0);
    state.score += gained;
    showPopup((centred ? "CENTRED +" : "RING +") + gained +
      (state.combo > 1 ? "  COMBO x" + state.combo : ""));
    audio.ring();
    if (state.ringIndex >= state.world.rings.length) {
      state.phase = "land";
      showPopup("ALL RINGS — LAND ON THE STRIP");
    }
    refreshTarget();
  }
}
function checkHazards() {
  const p = state.plane;
  for (const t of state.world.turbines) {
    if (Math.hypot(p.x - t.x, p.z - t.z) < 42 && Math.abs(p.alt - t.alt) < 95) {
      if (hurt(p, 18)) { showPopup("TURBINE STRIKE -18 HULL"); audio.thud(); }
    }
  }
  for (const b of state.world.birds) {
    const bx = b.x + Math.sin(state.time * 0.4 + b.phase) * 90;
    if (Math.hypot(p.x - bx, p.z - b.z) < 46 && Math.abs(p.alt - b.alt) < 55) {
      if (hurt(p, 10)) { showPopup("BIRD STRIKE -10 HULL"); audio.thud(); }
    }
  }
  for (const b of state.world.bergs) {
    if (Math.hypot(p.x - b.x, p.z - b.z) < b.w * 0.4 && p.alt < b.h + 70) {
      if (hurt(p, 14)) { showPopup("ICEBERG MAST -14 HULL"); audio.thud(); p.alt = b.h + 90; }
    }
  }
  if (p.alt < 46) {
    const s = state.world.strip;
    const onStrip = state.phase === "land" &&
      Math.abs(p.x - s.x) < s.width && p.z > s.z - 160 && p.z < s.z + s.length;
    if (onStrip && p.speed < 132 && Math.abs(p.bank) < 24) {
      endGame(true, "Clean splashdown on the lit strip. The coast is charted and the aurora keeps the watch.");
    } else if (onStrip) {
      if (hurt(p, 22)) { showPopup("HARD ARRIVAL — SLOW DOWN"); audio.thud(); }
      p.alt = 90; p.speed = Math.max(80, p.speed - 30);
    } else {
      if (hurt(p, 16)) { showPopup("WATER SKIM -16 HULL"); audio.thud(); }
      p.alt = 96; p.pitch = Math.max(p.pitch, 6);
    }
  }
}
function readInput() {
  let roll = 0, pitch = 0;
  if (keys.has("arrowleft") || keys.has("a")) roll -= 1;
  if (keys.has("arrowright") || keys.has("d")) roll += 1;
  if (keys.has("arrowup") || keys.has("w")) pitch += 1;
  if (keys.has("arrowdown") || keys.has("s")) pitch -= 1;
  if (mouse && state.mode === "flying") {
    const dx = (mouse.x - 640) / 640, dy = (mouse.y - 360) / 360;
    if (Math.abs(dx) > 0.14) roll = Math.max(-1, Math.min(1, dx * 1.5));
    if (Math.abs(dy) > 0.16) pitch = Math.max(-1, Math.min(1, -dy * 1.4));
  }
  return {
    roll, pitch,
    throttleUp: keys.has("shift"),
    throttleDown: keys.has("control"),
    boost: keys.has(" "),
  };
}
function update(dt) {
  state.time += dt;
  if (state.popup) { state.popup.t -= dt; if (state.popup.t <= 0) state.popup = null; }
  if (state.mode !== "flying") { audio.setEngine(0, 0, false); return; }
  state.timeLeft -= dt;
  const input = readInput();
  const result = stepFlight(state.plane, input, state.mission, state.world, dt, state.time);
  state.gust = result.gust; state.boost = result.boost;
  if (state.plane.inThermal) {
    state.score += Math.round(dt * 22);
    if (state.time - state.thermalSoundAt > 2.4) {
      state.thermalSoundAt = state.time; audio.thermal();
      showPopup("THERMAL LIFT — BATTERY CHARGING");
    }
  }
  checkRings();
  checkHazards();
  refreshTarget();
  audio.setEngine(state.plane.throttle, state.plane.speed, true);
  if (state.plane.hull <= 0) endGame(false, "The hull gave out over the fjord. The survey chart stays unfinished tonight.");
  else if (state.plane.fuel <= 0 && state.plane.alt < 70) endGame(false, "Out of fuel and settling onto cold water, short of the strip.");
  else if (state.timeLeft <= 0) endGame(false, "Polar dusk closed in before the survey was complete. The rings go dark.");
}
function draw() {
  if (state.mode === "title") drawTitle(ctx, state);
  else { drawScene(ctx, state); drawOverlay(ctx, state); }
}
function setupShot(name) {
  state.frozen = true;
  if (name === "title") {
    startMission(1); state.mode = "title"; state.selected = 1;
    state.plane.x = -160; state.plane.z = 1250; state.plane.alt = 360;
    state.plane.heading = 8; state.plane.bank = -14; state.plane.speed = 132;
    state.time = 14; refreshTarget();
  } else if (name === "thermal") {
    startMission(1);
    const ring = state.world.rings[2];
    state.ringIndex = 2; state.world.rings[0].done = true; state.world.rings[1].done = true;
    state.score = 780;
    const th = state.world.thermals[0];
    // Below and short of the ring, still turning onto it: the ring sits
    // up and to the right of the nose, clear of the airframe.
    state.plane.x = th.x - 90; state.plane.z = th.z - 620; state.plane.alt = ring.alt - 88;
    state.plane.heading = Math.atan2(ring.x - state.plane.x, ring.z - state.plane.z) * 180 / Math.PI - 9;
    if (state.plane.heading < 0) state.plane.heading += 360;
    state.plane.bank = -34; state.plane.speed = 126; state.plane.throttle = 0.58;
    state.plane.inThermal = true; state.plane.vsi = 31;
    state.timeLeft = 196; state.time = 21;
    showPopup("THERMAL LIFT +180");
    refreshTarget();
  } else if (name === "landing") {
    startMission(0);
    state.ringIndex = state.mission.rings;
    state.world.rings.forEach(r => { r.done = true; });
    state.phase = "land"; state.score = 1740;
    const s = state.world.strip;
    // Offset on final so the lit lane runs from the lower frame up to the
    // horizon beside the fuselage instead of hiding behind it.
    state.plane.x = s.x - 150; state.plane.z = s.z - 760; state.plane.alt = 118;
    state.plane.heading = 9; state.plane.bank = 7; state.plane.pitch = -4;
    state.plane.speed = 104; state.plane.throttle = 0.34; state.plane.vsi = -9;
    state.timeLeft = 74; state.time = 27;
    showPopup("FINAL APPROACH");
    refreshTarget();
  } else {
    startMission(1);
    const ring = state.world.rings[1];
    state.ringIndex = 1; state.world.rings[0].done = true; state.score = 460;
    // Closing on R2 from below-left, nose still swinging onto it, so the
    // full ring and its label read ahead of the plane, not behind it.
    state.plane.x = ring.x - 180; state.plane.z = ring.z - 820; state.plane.alt = ring.alt - 78;
    state.plane.heading = Math.atan2(ring.x - state.plane.x, ring.z - state.plane.z) * 180 / Math.PI - 9;
    if (state.plane.heading < 0) state.plane.heading += 360;
    state.plane.bank = -11; state.plane.speed = 138; state.plane.throttle = 0.72;
    state.plane.vsi = 7; state.timeLeft = 221; state.time = 16;
    refreshTarget();
  }
  draw();
}
addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
  audio.ensure();
  if (key === "m") { state.muted = audio.toggleMute(); return; }
  if (state.mode === "title") {
    if (key >= "1" && key <= "3") { state.selected = Number(key) - 1; state.mission = MISSIONS[state.selected]; }
    if (key === "enter") startMission(state.selected);
    if (key === "h") state.mode = "help";
    return;
  }
  if (key === "p" && (state.mode === "flying" || state.mode === "paused"))
    state.mode = state.mode === "flying" ? "paused" : "flying";
  else if (key === "h") state.mode = state.mode === "help" ? "flying" : "help";
  else if (key === "r" && state.mode !== "title") startMission(state.selected);
  else if (key === "enter" && (state.mode === "won" || state.mode === "lost")) startMission(state.selected);
  else if (key === "escape") { state.mode = "title"; }
  keys.add(key);
});
addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse = {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 720,
  };
});
canvas.addEventListener("pointerleave", () => { mouse = null; });
canvas.addEventListener("click", (event) => {
  canvas.focus(); audio.ensure();
  if (state.mode !== "title") return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * 1280;
  const y = (event.clientY - rect.top) / rect.height * 720;
  for (let i = 0; i < 3; i++) {
    const bx = 172 + i * 322;
    if (x >= bx && x <= bx + 292 && y >= 248 && y <= 436) { startMission(i); return; }
  }
});
if (shot) {
  setupShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
