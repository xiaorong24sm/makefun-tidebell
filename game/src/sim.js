// Pure game logic: seeded RNG, catch pricing, the tension duel, order rotation.
// No DOM here, so the test suite can drive the exact code the game runs.
import { SPECIES, RARITY, ORDERS, GEAR, SPOTS, PHASES } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  next.range = (a, b) => a + next() * (b - a);
  next.int = (a, b) => Math.floor(next.range(a, b + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

export function rollWeight(sp, rng) {
  const t = Math.pow(rng(), 1.6); // most fish mid-size, trophies are rare
  return +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t).toFixed(2);
}

// ---- size grades: S / M / L / TROPHY by weight percentile in the species range.
// Trophy pays a real bonus on top of the weight value and earns a journal crown.
export const GRADES = [
  { id: 'S', label: 'S', name: 'Small', mult: 1.00, icon: 'fish' },
  { id: 'M', label: 'M', name: 'Medium', mult: 1.05, icon: 'fish' },
  { id: 'L', label: 'L', name: 'Large', mult: 1.15, icon: 'star' },
  { id: 'TROPHY', label: 'TROPHY', name: 'Trophy', mult: 1.35, icon: 'crown' },
];
export function gradeOf(sp, kg) {
  const span = sp.kg[1] - sp.kg[0];
  const p = span > 0 ? Math.max(0, Math.min(1, (kg - sp.kg[0]) / span + 1e-9)) : 0;
  return p >= 0.88 ? GRADES[3] : p >= 0.65 ? GRADES[2] : p >= 0.35 ? GRADES[1] : GRADES[0];
}
export function catchValue(sp, kg) {
  const mid = (sp.kg[0] + sp.kg[1]) / 2;
  return Math.max(3, Math.round(RARITY[sp.rarity].base * (0.55 + 0.75 * (kg / mid)) * gradeOf(sp, kg).mult));
}

// ---- currents + tide --------------------------------------------------------
// Each spot has a current (data.js cur: [dir, strength]); the day phase scales
// it, so the tide chart can forecast the next phase honestly. A heavier bell
// resists lure drift; stronger bait makes fish hold against the flow.
export const TIDE_FACTOR = [0.80, 0.55, 1.00, 1.15]; // Dawn Noon Dusk Night
export function currentAt(spotIdx, phaseIdx, bellPower = 1, baitPower = 1) {
  const spot = SPOTS[Math.max(0, Math.min(5, spotIdx | 0))];
  const phase = ((phaseIdx | 0) % 4 + 4) % 4;
  const [dir, strength] = spot.cur;
  const flow = strength * TIDE_FACTOR[phase];
  const vx = dir * flow * 46 / (0.75 + 0.25 * Math.max(0.2, bellPower)); // lure drift px/s
  const fishVx = dir * flow * 46 * 0.38 / (0.80 + 0.20 * Math.max(0.2, baitPower));
  const label = flow < 0.35 ? 'gentle' : flow < 0.65 ? 'moderate' : 'strong';
  return { dir, strength, flow, vx, fishVx, label, arrow: dir > 0 ? '\u2192' : '\u2190' };
}
export function tideForecast(spotIdx, phaseIdx) {
  const phase = ((phaseIdx | 0) % 4 + 4) % 4, next = (phase + 1) % 4;
  const now = TIDE_FACTOR[phase], then = TIDE_FACTOR[next];
  const trend = then < now - 0.02 ? 'easing' : then > now + 0.02 ? 'building' : 'steady';
  return { phase, next, nextName: PHASES[next].name, trend,
    current: currentAt(spotIdx, phase), nextCurrent: currentAt(spotIdx, next) };
}
// Drift a point with the current, always clamped inside bounds (never OOB).
export function applyDrift(x, y, vx, dt, bounds) {
  return { x: Math.max(bounds.x0, Math.min(bounds.x1, x + vx * dt)),
           y: Math.max(bounds.y0, Math.min(bounds.y1, y)) };
}
// Sonar ring hit test, safe when the ring centre sits at surface/bed edge.
export const ringHits = (dist, r, max) => dist <= max && Math.abs(dist - r) < 34;
// A fish can only bite in open lure play: never while a menu/pause is up.
export const canBite = (mode, panel, paused) => mode === 'lure' && !panel && !paused;

// Weighted spawn pick for a spot + phase. Bait power lifts rare/legendary weight.
export function pickSpecies(spotIdx, phaseIdx, baitPower, rng) {
  const pool = SPECIES.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.spot === spotIdx);
  let total = 0;
  const weights = pool.map(({ sp }) => {
    let w = RARITY[sp.rarity].weight;
    if (!sp.phases.includes(phaseIdx)) w *= sp.rarity === 'legendary' ? 0.03 : 0.12; // off-hours scarce, legendaries near-absent
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') w *= baitPower;
    total += w; return w;
  });
  let r = rng() * total;
  for (let k = 0; k < pool.length; k++) { r -= weights[k]; if (r <= 0) return pool[k].i; }
  return pool[pool.length - 1].i;
}

// ---- The tension duel -------------------------------------------------------
// dist: 1 = full cast length, 0 = at the boat. tension: 0..100, snap above 100.
// Fish cycle: calm -> warn (0.6s telegraph) -> surge. Holding reels in and
// raises tension; surging while holding spikes it; releasing during a surge
// lets the fish run (dist grows). Slack line for too long slips the hook.
export function newDuel(sp, rodPower, startDist = 1, currentVx = 0) {
  return {
    sp, rodPower, dist: startDist, tension: 30, state: 'calm', tState: 0,
    calmFor: 1.4, slack: 0, result: null, surgeDir: 1,
    current: Math.max(-60, Math.min(60, currentVx || 0)), // + pushes fish away
  };
}

export function stepDuel(d, holding, dt, rng) {
  if (d.result) return d;
  d.tState += dt;
  const fight = d.sp.fight;
  if (d.state === 'calm' && d.tState >= d.calmFor) { d.state = 'warn'; d.tState = 0; }
  else if (d.state === 'warn' && d.tState >= 0.6) { d.state = 'surge'; d.tState = 0; d.surgeFor = 0.8 + fight * 0.7; }
  else if (d.state === 'surge' && d.tState >= d.surgeFor) {
    d.state = 'calm'; d.tState = 0;
    d.calmFor = Math.max(0.75, 2.1 - fight * 1.25) * (0.75 + rng() * 0.6);
  }
  const surging = d.state === 'surge';
  if (holding) {
    const eff = d.tension > 78 ? 0.45 : 1;                 // red zone: line barely moves
    const rodEff = Math.sqrt(d.rodPower);                  // top rod helps, never trivializes
    d.dist -= dt * 0.16 * rodEff * eff;
    d.tension += dt * (22 + fight * 26 + (surging ? 48 + fight * 55 : 0)) / rodEff;
  } else {
    d.tension -= dt * 52;
    if (surging) d.dist += dt * (0.045 + fight * 0.07);    // fish runs while you rest
    else d.dist += dt * 0.006;                              // gentle drift away
  }
  // current works on the hooked fish too: resting lets it carry the fish,
  // holding mostly checks it. A following current genuinely helps.
  d.dist += d.current * dt * 0.00028 * (holding ? 0.35 : 1);
  d.tension = Math.max(0, Math.min(112, d.tension));
  if (d.tension < 8) { d.slack += dt; } else d.slack = Math.max(0, d.slack - dt * 2);
  if (d.tension >= 100) d.result = 'snapped';
  else if (d.slack > 1.9) d.result = 'slipped';
  else if (d.dist > 1.25) d.result = 'escaped';
  else if (d.dist <= 0.04) d.result = 'landed';
  return d;
}

// Orders rotate deterministically: three active, completing one deals the next.
export function orderAt(n) { return ORDERS[((n % ORDERS.length) + ORDERS.length) % ORDERS.length]; }

// ---- economy + input guards (pure, so double-clicks are testable) -----------
// Buy once: a second buy of owned gear equips it and never charges again.
export function buyGear(save, gearId) {
  const g = GEAR.find(x => x.id === gearId);
  if (!g) return { ok: false, reason: 'unknown' };
  if (save.owned.includes(g.id)) { save.equipped[g.kind] = g.id; return { ok: true, reason: 'equipped', gear: g }; }
  if (save.coins < g.price) return { ok: false, reason: 'coins', gear: g };
  save.coins -= g.price; save.owned.push(g.id); save.equipped[g.kind] = g.id;
  return { ok: true, reason: 'bought', gear: g };
}
export function equipGear(save, gearId) {
  const g = GEAR.find(x => x.id === gearId);
  if (!g || !save.owned.includes(g.id)) return { ok: false, reason: 'unowned' };
  save.equipped[g.kind] = g.id; return { ok: true, reason: 'equipped', gear: g };
}
// Sell once: an empty crate pays 0 and reports 'empty', never double-pays.
export function sellLedger(save) {
  const total = save.ledger.reduce((a, c) => a + c.value, 0);
  if (!save.ledger.length || total <= 0) { save.ledger = []; return { ok: false, reason: 'empty', total: 0 }; }
  save.coins += total; save.ledger = [];
  return { ok: true, reason: 'sold', total };
}
export function unlockSpot(save, i) {
  const spot = SPOTS[i];
  if (!spot) return { ok: false, reason: 'unknown' };
  if (save.unlocked[i]) return { ok: true, reason: 'open', spot };
  if (save.coins < spot.unlock) return { ok: false, reason: 'coins', spot };
  save.coins -= spot.unlock; save.unlocked[i] = true;
  return { ok: true, reason: 'unlocked', spot };
}
// Panels and menus must never freeze a bite or a duel mid-surge.
export const canOpenPanel = (mode) => mode !== 'duel' && mode !== 'bite';
// Golden Hour expiry defers until the current duel resolves, so the fish on
// the line still scores instead of the timer stealing it mid-fight.
export const goldenExpired = (golden, mode) =>
  !!golden && golden.t <= 0 && mode !== 'duel' && mode !== 'bite' && mode !== 'caught';
// Keyboard focus ring over the on-screen buttons (Tab / Shift+Tab, Enter fires).
export function nextFocus(idx, len, dir) {
  if (!len) return -1;
  if (idx < 0 || idx >= len) return dir > 0 ? 0 : len - 1;
  return (idx + dir + len) % len;
}
