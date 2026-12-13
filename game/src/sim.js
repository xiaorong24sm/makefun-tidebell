// Pure game logic: seeded RNG, catch pricing, the tension duel, order rotation.
// No DOM here, so the test suite can drive the exact code the game runs.
import { SPECIES, RARITY, ORDERS, GEAR, SPOTS } from './data.js';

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

export function catchValue(sp, kg) {
  const mid = (sp.kg[0] + sp.kg[1]) / 2;
  return Math.max(3, Math.round(RARITY[sp.rarity].base * (0.55 + 0.75 * (kg / mid))));
}

// Weighted spawn pick for a spot + phase. Bait power lifts rare/legendary weight.
export function pickSpecies(spotIdx, phaseIdx, baitPower, rng) {
  const pool = SPECIES.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.spot === spotIdx);
  let total = 0;
  const weights = pool.map(({ sp }) => {
    let w = RARITY[sp.rarity].weight;
    if (!sp.phases.includes(phaseIdx)) w *= 0.12;            // off-hours: present but scarce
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
export function newDuel(sp, rodPower, startDist = 1) {
  return {
    sp, rodPower, dist: startDist, tension: 30, state: 'calm', tState: 0,
    calmFor: 1.6, slack: 0, result: null, surgeDir: 1,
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
    d.calmFor = Math.max(0.9, 2.4 - fight * 1.3) * (0.75 + rng() * 0.6);
  }
  const surging = d.state === 'surge';
  if (holding) {
    const eff = d.tension > 78 ? 0.45 : 1;                 // red zone: line barely moves
    d.dist -= dt * 0.21 * d.rodPower * eff;
    d.tension += dt * (19 + fight * 20 + (surging ? 42 + fight * 48 : 0)) / d.rodPower;
  } else {
    d.tension -= dt * 58;
    if (surging) d.dist += dt * (0.055 + fight * 0.085);    // fish runs while you rest
    else d.dist += dt * 0.006;                              // gentle drift away
  }
  d.tension = Math.max(0, Math.min(112, d.tension));
  if (d.tension < 8) { d.slack += dt; } else d.slack = Math.max(0, d.slack - dt * 2);
  if (d.tension >= 100) d.result = 'snapped';
  else if (d.slack > 2.2) d.result = 'slipped';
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
