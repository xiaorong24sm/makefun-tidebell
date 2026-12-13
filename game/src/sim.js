// Pure game logic: seeded RNG, catch pricing, the tension duel, order rotation.
// No DOM here, so the test suite can drive the exact code the game runs.
import { SPECIES, RARITY, ORDERS, GEAR, SPOTS, PHASES, MEDALS } from './data.js';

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

// ---- currents + tide ---
// Each spot has a current (data.js cur: [dir, strength]); the day phase scales
// it, so the tide chart can forecast the next phase honestly. A heavier bell
// resists lure drift; stronger bait makes fish hold against the flow.
export const TIDE_FACTOR = [0.80, 0.55, 1.00, 1.15]; // Dawn Noon Dusk Night
export function currentAt(spotIdx, phaseIdx, bellPower = 1, baitPower = 1) {
  const spot = SPOTS[Math.max(0, Math.min(SPOTS.length - 1, spotIdx | 0))];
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

// Weighted spawn pick for a spot + phase. Bait lifts rare weight in full, but
// legendary attraction saturates: only 10% of the bait bonus applies, so the
// best bait raises legendary share ~1.13x, not 2.3x (targeted legendary stays
// a hunt, <=~12% of optimal casts). The unused attraction spills to the rare
// species instead, so common weights and shares are exactly unchanged.
export function pickSpecies(spotIdx, phaseIdx, baitPower, rng) {
  const pool = SPECIES.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.spot === spotIdx);
  const legMult = 1 + 0.10 * Math.max(0, baitPower - 1);
  let total = 0, spill = 0;
  const weights = pool.map(({ sp }) => {
    let w = RARITY[sp.rarity].weight;
    if (!sp.phases.includes(phaseIdx)) w *= sp.rarity === 'legendary' ? 0.03 : 0.12; // off-hours scarce, legendaries near-absent
    if (sp.rarity === 'rare') w *= baitPower;
    else if (sp.rarity === 'legendary') { spill += w * (baitPower - legMult); w *= legMult; }
    total += w; return w;
  });
  pool.forEach(({ sp }, k) => { if (sp.rarity === 'rare') { weights[k] += spill; total += spill; } });
  // Absolute share cap: in a legendary's home phase at a spot where most
  // commons are off-hours (Ice Shelf at night) the pool shrinks and the
  // legendary share would spike past 3.5%/fish. Cap it at 1.6% of spawns;
  // the excess transfers to the rare species, total and commons untouched.
  const legK = pool.findIndex(({ sp }) => sp.rarity === 'legendary');
  const capW = 0.016 / 0.984 * (total - weights[legK]);
  if (weights[legK] > capW) {
    const excess = weights[legK] - capW; weights[legK] = capW;
    pool.forEach(({ sp }, k) => { if (sp.rarity === 'rare') weights[k] += excess; });
  }
  let r = rng() * total;
  for (let k = 0; k < pool.length; k++) { r -= weights[k]; if (r <= 0) return pool[k].i; }
  return pool[pool.length - 1].i;
}

// Spawn variety guarantee: at least 3 species on screen when the spot has
// them, so passive play never faces a monoculture. Duplicate slots are
// swapped for missing species, active-phase ones first. Pure + testable.
export function ensureVariety(indices, spotIdx, phaseIdx) {
  const out = [...indices];
  const present = new Set(out);
  if (present.size >= 3) return out;
  // Variety picks prefer active-phase commons/fines and NEVER inject the
  // legendary: at spots where two commons dominate the pool (Kelp at dawn)
  // the guarantee otherwise becomes a legendary dispenser.
  const rank = { common: 0, fine: 1, rare: 2, legendary: 3 };
  const missing = SPECIES.map((sp, i) => ({ sp, i }))
    .filter(({ sp, i }) => sp.spot === spotIdx && !present.has(i) && sp.rarity !== 'legendary')
    .sort((a, b) => (b.sp.phases.includes(phaseIdx) ? 1 : 0) - (a.sp.phases.includes(phaseIdx) ? 1 : 0)
      || rank[a.sp.rarity] - rank[b.sp.rarity]);
  for (const { i } of missing) {
    if (present.size >= 3) break;
    const counts = {};
    out.forEach(v => counts[v] = (counts[v] || 0) + 1);
    const slot = out.findIndex(v => counts[v] > 1);
    if (slot < 0) break;
    out[slot] = i; present.add(i);
  }
  return out;
}

// ---- The tension duel ---
// dist: 1 = full cast length, 0 = at the boat. tension: 0..100, snap above 100.
// Fish cycle: calm -> warn (0.6s telegraph) -> surge. Surge strength varies
// and is labelled before it lands: SURGE (one bolt) or BIG SURGE (two bolts,
// harder + longer). Rare and legendary fish FEINT: a fake warn that cancels
// (labelled FEINT), then a guaranteed BIG SURGE soon after, so releasing on
// every warn bleeds slack and holding greedily through a big warn can snap.
// Tension has inertia: its velocity lags the target rate, so the needle
// overshoots briefly after you release. Commons stay friendly: weak surges,
// no feints, almost no inertia. Tuned against a 250ms reaction-delay human
// model (balance-sim): starter rod lands ~100% common / ~79% rare / ~65%
// legendary; better rods reel faster and calm the line, never trivialize.
export function newDuel(sp, rodPower, startDist = 1, currentVx = 0) {
  return {
    sp, rodPower, dist: startDist, tension: 30, vel: 0, state: 'calm', tState: 0, t: 0, fatigue: 0,
    calmFor: 1.4, slack: 0, result: null, surgeDir: 1,
    big: false, power: 1, feint: false, feintT: 0, nextBig: false, warns: 0,
    current: Math.max(-60, Math.min(60, currentVx || 0)), // + pushes fish away
  };
}

export function stepDuel(d, holding, dt, rng) {
  if (d.result) return d;
  d.tState += dt;
  d.t = (d.t || 0) + dt;
  d.feintT = Math.max(0, d.feintT - dt);
  // Fatigue: after 15s the fish tires over the next 6s (labelled TIRING in
  // the HUD). Effective fight decays to half, feints fade, and the fish
  // gives line faster, so marathon legendary duels resolve instead of
  // dragging: median stays ~15s, the long tail compresses hard.
  d.fatigue = Math.max(0, Math.min(1, (d.t - 15) / 6));
  const fight = d.sp.fight * (1 - 0.55 * d.fatigue);
  if (d.state === 'calm' && d.tState >= d.calmFor) {
    d.state = 'warn'; d.tState = 0; d.warns++;
    const forcedBig = d.nextBig; d.nextBig = false;
    d.big = forcedBig || rng() < 0.30 + fight * 0.18;
    d.power = d.big ? 1.30 + fight * 0.25 : 0.72 + fight * 0.20;
    const feintP = (d.sp.rarity === 'legendary' || d.sp.rarity === 'rare' ? 0.30 : 0) * (1 - 0.7 * d.fatigue);
    // first warn is always honest; the post-feint BIG warn never feints again
    d.feint = !forcedBig && d.warns > 1 && rng() < feintP;
    if (d.feint) { d.big = false; d.power = 0.72 + fight * 0.20; }
  } else if (d.state === 'warn' && d.tState >= 0.6) {
    d.tState = 0;
    if (d.feint) { // fake-out: label it, then the real BIG surge follows fast
      d.state = 'calm'; d.feint = false; d.feintT = 0.9; d.nextBig = true; d.feintSeen = true;
      d.calmFor = 0.55 + rng() * 0.35;
    } else {
      d.state = 'surge';
      d.surgeFor = (0.85 + fight * 0.55) * (d.big ? 1.18 : 0.9);
    }
  } else if (d.state === 'surge' && d.tState >= d.surgeFor) {
    d.state = 'calm'; d.tState = 0;
    d.calmFor = Math.max(0.7, 1.75 - fight * 0.95) * (0.75 + rng() * 0.6);
  }
  const surging = d.state === 'surge';
  const rodEff = Math.sqrt(d.rodPower);
  let target;
  if (holding) {
    const eff = d.tension > 78 ? 0.45 : 1;                 // red zone: line barely moves
    d.dist -= dt * 0.185 * (0.82 + 0.18 * d.rodPower) * eff * (1 + 0.55 * d.fatigue); // tired fish gives line
    target = (20 + fight * 24 + (surging ? (40 + fight * 48) * d.power : 0)) / Math.pow(rodEff, 0.35);
  } else {
    target = -46;
    if (surging) d.dist += dt * (0.045 + fight * 0.075) * (d.big ? 1.25 : 0.9); // fish runs
    else d.dist += dt * 0.006;                              // gentle drift away
  }
  // tension inertia: velocity chases the target rate with a fight-scaled lag,
  // so releasing late overshoots and re-holding ramps instead of jumping.
  const tau = 0.04 + fight * 0.08;
  d.vel += (target - d.vel) * (1 - Math.exp(-dt / tau));
  // current works on the hooked fish too: resting lets it carry the fish,
  // holding mostly checks it. A following current genuinely helps.
  d.dist += d.current * dt * 0.00028 * (holding ? 0.35 : 1);
  d.tension = Math.max(0, Math.min(112, d.tension + d.vel * dt));
  if (d.tension < 8) { d.slack += dt; } else d.slack = Math.max(0, d.slack - dt * 2);
  if (d.tension >= 100) d.result = 'snapped';
  else if (d.slack > 1.9) d.result = 'slipped';
  else if (d.dist > 1.25) d.result = 'escaped';
  else if (d.dist <= 0.04) d.result = 'landed';
  return d;
}

// ---- medals + Daily Tide ---
// Medal counters live in save.stats; a few read straight off the save itself
// (journal size, best Golden score, gear owned) so old saves keep their due.
export function medalValue(save, stat) {
  const s = (save && save.stats) || {};
  if (stat === 'caught') return save.totalCaught || 0;
  if (stat === 'journal') return Object.keys(save.journal || {}).length;
  if (stat === 'golden') return save.bestGolden || 0;
  if (stat === 'gear') return (save.owned || []).length;
  if (stat === 'spots') return (s.visited || []).length;
  if (stat === 'phases') return (s.phases || []).length;
  if (stat === 'combo') return Math.max(1, s.combo || 1);
  return s[stat] || 0;
}
export function medalProgress(save, medal) {
  const raw = Math.max(0, Math.floor(medalValue(save, medal.stat)) || 0);
  return { value: Math.min(raw, medal.target), raw, target: medal.target, done: raw >= medal.target };
}
// Award every newly-earned medal exactly once; returns the fresh ones.
export function awardMedals(save) {
  if (!Array.isArray(save.medals)) save.medals = [];
  const fresh = [];
  for (const m of MEDALS)
    if (!save.medals.includes(m.id) && medalProgress(save, m).done) { save.medals.push(m.id); fresh.push(m); }
  return fresh;
}
// Daily Tide: one date-seeded target (species + its home spot + a phase it is
// active in), bonus paid once per local calendar day. The date string is the
// seed, so every player sees the same tide and tomorrow rolls a new one.
export function localDateStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function dailyTide(dateStr) {
  let h = 2166136261;
  for (const ch of String(dateStr)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rng = makeRng(h >>> 0);
  const phase = rng.int(0, 3);
  const pool = SPECIES.map((sp, i) => i).filter(i => SPECIES[i].phases.includes(phase) && SPECIES[i].rarity !== 'legendary'); // daily stays achievable
  const sp = pool[rng.int(0, pool.length - 1)];
  const bonus = { common: 120, fine: 200, rare: 350 }[SPECIES[sp].rarity];
  return { date: String(dateStr), sp, spot: SPECIES[sp].spot, phase, bonus };
}
export function claimDaily(save, spIdx, spotIdx, phaseIdx, dateStr) {
  const daily = dailyTide(dateStr);
  if (save.daily && save.daily.date === dateStr) return { ok: false, reason: 'done', daily };
  if (spIdx !== daily.sp || spotIdx !== daily.spot || phaseIdx !== daily.phase)
    return { ok: false, reason: 'miss', daily };
  save.daily = { date: dateStr };
  save.coins += daily.bonus;
  if (!save.stats) save.stats = {};
  save.stats.daily = (save.stats.daily || 0) + 1;
  return { ok: true, bonus: daily.bonus, daily };
}

// Orders rotate deterministically: three active, completing one deals the next.
export function orderAt(n) { return ORDERS[((n % ORDERS.length) + ORDERS.length) % ORDERS.length]; }

// ---- economy + input guards (pure, so double-clicks are testable) ---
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
