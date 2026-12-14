import { SPOTS, SPECIES, PHASES, GEAR, MEDALS } from './data.js';
import { makeRng, rollWeight, catchValue, expectedCatchValue, addCoins, pickSpecies, newDuel, stepDuel, orderAt,
 buyGear, equipGear, sellLedger, unlockSpot, canOpenPanel, goldenExpired, nextFocus,
 gradeOf, currentAt, applyDrift, ringHits, canBite, ensureVariety,
 awardMedals, awardTales, collection, pinDaily, localDateStr, claimDaily, queueToast, ageToasts, fxMods, gearFx,
 revealRate, calmRadius, ringReaction, driftVx, modalAllows, swimGait, toastHeld, nextGearFocus } from './sim.js';
import { loadSave, storeSave, freshSave } from './save.js';
import { AudioEngine } from './audio.js';
import { render, W, H, SURFACE } from './render.js';
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const rng = makeRng(parseInt(params.get('seed') || '20261213', 10));
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let DPR = 0; // backing store follows display density
const statusEl = document.getElementById('status');
const audio = new AudioEngine();
const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const save0 = SHOT ? freshSave() : loadSave(window.localStorage);
const G = {
 save: save0,
 mode: 'title', panel: null, paused: false, time: 0, reduced,
 fish: [], rings: [], particles: [], buttons: [],
 mouse: { x: 820, y: 420 }, aimPoint: { x: 820, y: 420 },
 lure: { x: 820, y: 420 }, castAnim: null, ringCooldown: 0,
 hooked: { x: 820, y: 420 }, hookedFish: null, duel: null, biteT: 0, bitePerfect: false,
 lastCatch: null, combo: 1, golden: null, toast: null, toasts: [], flash: null,
 daily: pinDaily(save0,localDateStr()), dailyT: 0,
 holding: false, ptrHold: false, ptrs: new Set(), keys: {}, reelClickT: 0, prevDuelState: 'calm', shot: !!SHOT,
 focusAction: null, focusVisible: false, inputLockT: 0, landT: 0, quietT: 9, ripples: [], leap: null, tideT: 0,
};
const save = G.save;
audio.muted = save.muted; audio.phase = save.phase;
awardMedals(save); awardTales(save); persist(); // pin + any migration awards
const gearPower = (kind) => (GEAR.find(g => g.id === save.equipped[kind]) || { power: 1 }).power;
const gFx = (kind) => gearFx(save.equipped[kind]);
const deepMul = (sp) => gFx('rod') === 'deep' && sp.depth === 2 ? 1.25 : 1;
const estValue = (sp) => expectedCatchValue(sp,fxMods(gFx('bait')).size || 0,deepMul(sp));
const DEPTH_Y = [302, 448, 590];
const { max, min } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
function persist() { if (!SHOT) storeSave(window.localStorage, save); }
function toast(text, secs = 2.6, sound = false) {
 queueToast(G.toasts, { text, t: secs, sound, medal: sound });
}
function checkMedals() {
 for (const m of awardMedals(save)) toast(`Medal unlocked: ${m.name}!`, 3.4, true);
 for (const t of awardTales(save)) toast(`Harbor Tale unlocked: ${t.name} (${save.tales.length}/24)!`, 3.4, true);
}
function say(text) { if (statusEl) statusEl.textContent = text; }
function refocus(from, to) { // hand focus to a live button
 if (G.focusVisible && G.focusAction === from) { G.focusAction = to; say(`Button: ${focusLabel(to)}`); } }
function closePanel() { // focus back to the rail button
 if (G.focusVisible) { G.focusAction = !G.panel || G.panel === 'help' ? 'shop' : G.panel;
  say(`Button: ${focusLabel(G.focusAction)}`); }
 G.panel = null; G.inputLockT = 0.22; }
function spawnFish() {
 G.fish = [];
 const bait = gearPower('bait');
 const target = G.daily.spot === save.spot ? G.daily.sp : (save.orders[0] || {}).sp;
 const opts = { rodFx: gFx('rod'), baitFx: gFx('bait'), target };
 const counts = {}, picks = [];
 for (let i = 0; i < 13; i++) {
  let spIdx = pickSpecies(save.spot, save.phase, bait, rng, opts);
  for (let r = 0; r < 6 && (counts[spIdx] || 0) >= 4; r++)
   spIdx = pickSpecies(save.spot, save.phase, bait, rng, opts);
  counts[spIdx] = (counts[spIdx] || 0) + 1;
  picks.push(spIdx);
 }
 for (const spIdx of ensureVariety(picks, save.spot, save.phase)) {
  const sp = SPECIES[spIdx];
  G.fish.push({
   sp: spIdx, x: rng.range(380, 1100), y: DEPTH_Y[sp.depth] + rng.range(-52, 52),
   dir: rng() < 0.5 ? -1 : 1, speed: rng.range(14, 34) * (sp.behavior === 'lazy' ? 0.55 : 1),
   scale: rng.range(0.85, 1.2), phase: rng.range(0, 6.28), reveal: 0, reactT: 0,
   state: 'swim', interest: 0, nibbleT: 0, wanderT: rng.range(2, 6), bank: 0, vx: 0, vy: 0,
  });
 }
}
function ensureOrders() {
 while (save.orders.length < 3) {
  const o = orderAt(save.orderCursor++);
  if (!save.orders.some(a => a.sp === o.sp)) save.orders.push({ ...o, got: 0 });
 }
}
function splash(x, y, n, color = '#dff4ff', spread = 130) {
 if (reduced) n = Math.ceil(n / 3);
 if (G.particles.length > 240) G.particles.splice(0, G.particles.length - 240);
 for (let i = 0; i < n; i++) {
  G.particles.push({
   x, y, vx: rng.range(-spread, spread), vy: rng.range(-260, -60),
   r: rng.range(1.6, 4.2), life: rng.range(0.5, 1), color, grav: 620,
  });
 }
}
function ripple(x, big = 1) { if (!reduced && G.ripples.length < 14) G.ripples.push({ x, t: 0, big }); }
function bubbles(x, y, n) {
 for (let i = 0; i < n; i++) G.particles.push({
  x: x + rng.range(-16, 16), y: y + rng.range(-8, 8), vx: rng.range(-12, 12),
  vy: rng.range(-70, -34), r: rng.range(1.4, 3.6), life: rng.range(0.7, 1.6), color: '#c8f0ffcc', grav: -40,
 });
}
function cast() {
 if (G.mode !== 'aim') return;
 audio.ensure(); audio.cast();
 G.mode = 'cast';
 G.castAnim = { t: 0, fromX: 278, fromY: 150, toX: G.aimPoint.x, toY: G.aimPoint.y };
 save.casts++;
 if (save.casts % 4 === 0) {
  save.phase = (save.phase + 1) % 4;
  audio.phase = save.phase; spawnFish();
  toast(`${PHASES[save.phase].name} settles over ${SPOTS[save.spot].name}. New fish stir.`);
 }
 persist();
}
function ring() {
 if (G.mode !== 'lure' || G.ringCooldown > 0) return;
 const power = gearPower('bell');
 G.ringCooldown = 1.1; G.quietT = 0;
 if (fxMods(gFx('bell')).pulse) G.tideT = fxMods(gFx('bell')).pulse;
 G.rings.push({ x: G.lure.x, y: G.lure.y, r: 8, max: 200 * power * (fxMods(gFx('rod')).ring || 1), hit: new Set() });
 audio.ensure(); audio.bell(power);
 bubbles(G.lure.x, G.lure.y, 10);
}
function startBite(f) {
 G.mode = 'bite'; G.biteT = 0; G.hookedFish = f; f.state = 'hooked';
 G.hooked.x = f.x; G.hooked.y = f.y;
 audio.bite(); ripple(f.x, 1.6); ripple(f.x, 1); splash(f.x, SURFACE, 30); splash(f.x, f.y, 18, '#ffe9a8', 90);
 bubbles(f.x, f.y, 14); G.flash = { a: 0.20, color: '#fff3c8' };
 say(`Bite! A ${SPECIES[f.sp].name}. Press Space to hook.`);
}
function hook() {
 if (G.mode !== 'bite') return;
 G.bitePerfect = G.biteT < 0.35 * (fxMods(gFx('rod')).crit || 1);
 const sp = SPECIES[G.hookedFish.sp];
 const startDist = clamp((G.hooked.x - 300) / 900, 0.38, 1);
 G.duel = newDuel(sp, gearPower('rod'), startDist, driftVx(currentAt(save.spot, save.phase, gearPower('bell'), gearPower('bait')).vx, gFx('bell')), gFx('rod'));
 G.prevDuelState = 'calm';
 G.mode = 'duel';
 audio.hook(G.bitePerfect);
 say(`Hooked a ${sp.name}. Hold to reel, release on surges.`);
}
function endDuel(result) {
 const f = G.hookedFish, sp = SPECIES[f.sp];
 audio.creak(0, false);
 if (result === 'landed') {
  const kg = rollWeight(sp, rng, fxMods(gFx('bait')).size || 0),
   value = catchValue(sp, kg, deepMul(sp)), grade = gradeOf(sp, kg);
  const isNew = !save.journal[f.sp];
  const rec = save.journal[f.sp] || { count: 0, bestKg: 0, trophy: false };
  rec.count++; rec.bestKg = max(rec.bestKg, kg);
  if (grade.id === 'TROPHY') rec.trophy = true;
  save.journal[f.sp] = rec;
  save.ledger.push({ sp: f.sp, kg, value, grade: grade.id });
  if (save.ledger.length > 60) { const old = save.ledger.shift();
   addCoins(save,old.value); save.stats.sold += old.value;
   toast(`Crate full: oldest fish auto-sold +${old.value}c. Sell soon!`,3.4); }
  G.landT = reduced ? 0.4 : 1; G.leap = { x: G.hooked.x, y: G.hooked.y, sp: f.sp, scale: f.scale }; ripple(210, 1.4);
  save.totalCaught++;
  if (G.bitePerfect) G.combo = min(8, G.combo + (fxMods(gFx('rod')).combo || 1));
  if (G.golden) { G.golden.score += value * G.combo; G.golden.caught++;
   save.bestGolden = max(save.bestGolden,G.golden.score); }
  { const st = save.stats;
   if (sp.rarity === 'legendary') st.legendary++;
   if (sp.rarity === 'rare') st.rare++;
   if (grade.id === 'TROPHY') st.trophy++;
   if (sp.behavior === 'shy') st.shy++;
   if (sp.behavior === 'bold') st.bold++;
   if (save.phase === 3) st.night++;
   if (currentAt(save.spot, save.phase).flow >= 0.65) st.strong++;
   if (G.bitePerfect) st.perfect++;
   if (G.duel && G.duel.feintSeen) st.feint++;
   if (G.golden) st.goldenFish++;
   st.combo = max(st.combo, G.combo);
   if (!st.phases.includes(save.phase)) st.phases.push(save.phase);
   if (!st.visited.includes(save.spot)) st.visited.push(save.spot);
  }
  for (const o of save.orders) {
   if (o.sp === f.sp && o.got < o.count) {
    o.got++;
    if (o.got >= o.count) { addCoins(save,o.bonus); save.stats.orders++;
     toast(`Order complete: +${o.bonus} coins!`); audio.coin(); }
   }
  }
  save.orders = save.orders.filter(o => o.got < o.count);
  ensureOrders();
  {
   const today = localDateStr();
   if (today !== G.daily.date) { G.daily = pinDaily(save,today); persist(); }
   const claim = claimDaily(save, f.sp, save.spot, save.phase, today);
   if (claim.ok) { toast(`Daily Tide complete: +${claim.bonus} coins!`, 3.6); audio.coin(); }
  }
  checkMedals();
  G.lastCatch = { sp: f.sp, kg, value, isNew, perfect: G.bitePerfect, grade: grade.id };
  G.mode = 'caught';
  audio.fanfare(sp.rarity === 'legendary');
  for (let i = 0; i < 26; i++) {
   const u = i / 26;
   G.particles.push({
    x: G.hooked.x + (76 - G.hooked.x) * u * 0.35, y: G.hooked.y - Math.sin(u * Math.PI) * 130,
    vx: (76 - G.hooked.x) * 1.15, vy: -240 + u * 160, r: rng.range(1.8, 4),
    life: rng.range(0.7, 1.2), color: '#ffe9a8', grav: 640,
   });
  }
  splash(76, SURFACE - 34, 22, '#ffe9a8', 80); splash(210, SURFACE, 18);
  say(`Caught a ${grade.name} grade ${sp.name}, ${kg.toFixed(2)} kilograms, worth ${value} coins.`);
 } else {
  const lost = estValue(sp);
  const msgs = { snapped: `SNAPPED! -${lost}c fish + bait lost. Release through surges.`,
   slipped: `SLACK SLIP! -${lost}c gone. Keep tension in the green.`,
   escaped: `ESCAPED! -${lost}c to deep water.` };
  toast(msgs[result] || 'It got away.');
  if (result === 'snapped') {
   audio.snap(); G.flash = { a: 0.22, color: '#ffb0a0' };
   splash(G.hooked.x, G.hooked.y, 26, '#ffd9d0', 170);
   splash(G.hooked.x, SURFACE, 18);
  }
  G.combo = 1; G.mode = 'aim';
  say(msgs[result]);
 }
 G.hookedFish = null; G.duel = null; G.holding = false; G.inputLockT = 0.28;
 spawnFish(); persist();
 if (goldenExpired(G.golden, G.mode)) endGolden();
}
function primaryAction() {
 audio.ensure();
 if (G.panel || G.paused || G.inputLockT > 0) return;
 if (G.mode === 'title') { G.mode = 'aim'; spawnFish(); return; }
 if (G.mode === 'aim') cast();
 else if (G.mode === 'lure') ring();
 else if (G.mode === 'bite') hook();
 else if (G.mode === 'caught' && G.landT <= 0.45) { G.mode = 'aim'; }
}
function setSpot(i) {
 if (G.paused) return;
 if (G.panel) { toast('Close the panel first (Esc), then pick a spot.'); return; }
 if (G.mode === 'title' || G.mode === 'caught') { toast(G.mode === 'title' ? 'Start fishing first.' : 'Keep fishing first.'); return; }
 if (!canOpenPanel(G.mode)) { toast('Land this fish first!'); return; }
 if (G.inputLockT > 0) return;
 if (i === save.spot && save.unlocked[i]) { G.panel = null; return; }
 const r = unlockSpot(save, i);
 if (!r.ok) { toast(`${SPOTS[i].name} needs ${SPOTS[i].unlock} coins. Sell your catch and finish orders.`); return; }
 if (r.reason === 'unlocked') { toast(`${SPOTS[i].name} unlocked!`); audio.coin(); }
 save.spot = i; G.mode = 'aim'; G.panel = null; G.holding = false; G.rings = []; G.inputLockT = 0.2;
 if (!save.stats.visited.includes(i)) save.stats.visited.push(i);
 checkMedals();
 spawnFish(); persist();
 say(`Now fishing ${SPOTS[i].name}, ${PHASES[save.phase].name}.`);
}
function focusLabel(a) { // spoken name, never a raw action id
 const i = a.indexOf(':'), id = a.slice(i + 1);
 if (a.startsWith('spot:')) return `${SPOTS[id].name} spot${save.unlocked[id] ? '' : `, locked, ${SPOTS[id].unlock} coins`}`;
 if (a.startsWith('tab:')) return `${id} tab`;
 if (i > 0) { const g = GEAR.find(x => x.id === id);
  return g ? `${a.startsWith('buy') ? 'Buy' : 'Equip'} ${g.name}` : a; }
 return { play: 'Start fishing', continue: 'Keep fishing', golden: 'Golden Hour',
  'sell-all': 'Sell all fish', 'close-panel': 'Close panel', resume: 'Resume',
  mute: save.muted ? 'Unmute' : 'Mute' }[a] || a[0].toUpperCase() + a.slice(1);
}
function doButton(action) {
 if (G.paused && action !== 'resume' && action !== 'mute') return;
 if (!modalAllows(G.panel, action)) { toast('Close the panel first (Esc).'); return; }
 audio.ensure(); audio.ui();
 const menuAction = /^(spot:|tab:|buy:|equip:|shop$|journal$|orders$|ledger$|medals$|tales$|golden$|sell-all$|play$|continue$)/.test(action);
 if (menuAction && !canOpenPanel(G.mode)) { toast('Land this fish first!'); return; }
 if (action.startsWith('spot:')) return setSpot(+action.slice(5));
 if (action.startsWith('tab:')) { G.panel = action.slice(4); return; }
 if (action.startsWith('buy:') || action.startsWith('equip:')) {
  const id = action.slice(action.indexOf(':') + 1);
  const r = action.startsWith('buy:') ? buyGear(save, id) : equipGear(save, id);
  if (!r.ok && r.reason === 'coins') toast(`Need ${r.gear.price} coins for the ${r.gear.name}.`);
  else if (!r.ok) toast('That gear is not yours yet.');
  else if (r.reason === 'bought') { audio.coin(); toast(`${r.gear.name} bought and equipped.`); }
  else toast(`${r.gear.name} equipped.`);
  if (r.ok) refocus(action, nextGearFocus(id, save.owned, save.equipped));
  checkMedals(); persist(); return;
 }
 switch (action) {
  case 'play': G.mode = 'aim'; spawnFish(); refocus('play', 'shop'); break;
  case 'continue': G.mode = 'aim'; G.inputLockT = 0.28; refocus('continue', 'shop'); break;
  case 'shop': case 'journal': case 'orders': case 'ledger': case 'medals': case 'tales':
   G.panel = action; G.holding = false; break;
  case 'close-panel': closePanel(); break;
  case 'resume': if (G.paused) { G.paused = false; G.holding = !!(G.keys.Space || G.ptrHold); refocus('resume', 'mute'); } break;
  case 'mute': toggleMute(); break;
  case 'sell-all': {
   const r = sellLedger(save);
   if (r.ok) { audio.coin(); save.stats.sold += r.total;
    toast(`Sold the crate for ${r.total} coins.`); refocus('sell-all', 'tab:ledger'); checkMedals(); }
   else toast('The crate is already empty.');
   persist(); break;
  }
  case 'golden':
   if (G.mode === 'title' || G.mode === 'caught') toast('Keep fishing first.');
   else if (G.golden) endGolden();
   else { G.golden = { t: 90, score: 0, caught: 0 }; G.combo = 1; if (G.mode === 'title') { G.mode = 'aim'; spawnFish(); } toast('Golden Hour: 90 seconds. Perfect hooks raise your combo!'); }
   break;
 }
}
function endGolden() {
 if (!G.golden) return;
 const bonus = Math.floor(G.golden.score / 8);
 addCoins(save,bonus);
 save.bestGolden = max(save.bestGolden, G.golden.score);
 toast(`Golden Hour over: score ${G.golden.score} vs par 500, ${G.golden.caught} fish, +${bonus} coins. Best ${save.bestGolden}.`, 4);
 G.golden = null; G.combo = 1; audio.fanfare(false); checkMedals(); persist();
}
function toggleMute() {
 save.muted = !save.muted; audio.ensure(); audio.setMuted(save.muted);
 toast(save.muted ? 'Sound off.' : 'Sound on.'); persist();
}
function updateFish(dt) {
 const bait = gearPower('bait'), bf = gFx('bait'), night = save.phase === 3;
 const rad = (b) => bait * (bf === 'glow' && night ? 1.5 : bf === 'honey' && b === 'curious' ? 1.35
  : bf === 'blood' && b === 'bold' ? 1.45 : bf === 'still' && b === 'shy' ? 1.4 : 1);
 const cur = currentAt(save.spot, save.phase, gearPower('bell'), bait);
 for (const f of G.fish) {
  if (f.state === 'hooked') continue;
  const sp = SPECIES[f.sp], bh = sp.behavior;
  f.reveal = max(0, f.reveal - dt * revealRate(gFx('bell'), gearPower('bell')));
  f.reactT = max(0, f.reactT - dt);
  const dx = G.lure.x - f.x, dy = G.lure.y - f.y, dist = Math.hypot(dx, dy);
  if (G.mode === 'lure' && f.state === 'swim' && dist < 122 * rad(bh) && (bh === 'curious' || bh === 'bold')) {
   f.state = 'approach'; f.interest = max(f.interest, 0.4);
  }
  if (G.mode === 'lure' && f.state === 'swim' &&
    G.quietT > (bf === 'still' ? 0.5 : fxMods(gFx('bell')).calm && bh === 'shy' ? 0.9 : 1.6) &&
    (bh === 'shy' || bh === 'lazy') &&
    dist < calmRadius(bh, gFx('bell')) * rad(bh)) {
   f.state = 'approach'; f.interest = max(f.interest, 0.55);
  }
  const px = f.x, py = f.y;
  if (f.state === 'approach' && G.mode === 'lure') {
   const sp2 = (bh === 'bold' ? 150 : bh === 'shy' ? 60 : bh === 'lazy' ? 70 : 80) * (f.interest > 0.7 ? 1.25 : 0.72)
    * (bf === 'honey' && bh === 'curious' ? 1.6 : bf === 'blood' && bh === 'bold' ? 1.5 : bf === 'still' && bh === 'shy' ? 1.6 : bf === 'glow' && night ? 1.3 : 1);
   f.x += ((dx / (dist || 1)) * sp2 + cur.fishVx) * dt; f.y += (dy / (dist || 1)) * sp2 * dt;
   f.dir = dx >= 0 ? 1 : -1;
   if (dist < 52) {
    if (!f.nibbleNeed) f.nibbleNeed = rng.range(1.4, 2.6) / bait * (f.interest > 0.7 ? 0.75 : 1);
    f.nibbleT += dt;
    if (f.nibbleT > 0.45 && rng() < dt * 0.5 * bait) audio.nibble();
    if (canBite(G.mode, G.panel, G.paused) && f.nibbleT > f.nibbleNeed) { f.nibbleNeed = 0; startBite(f); return; }
   } else { f.nibbleT = max(0, f.nibbleT - dt); if (dist > 110) f.nibbleNeed = 0; }
   if (f.interest <= 0 && dist > 190) f.state = 'swim';
   f.interest = max(0, f.interest - dt * 0.05);
  } else if (f.state === 'flee') {
   const adt = reduced ? dt * 0.25 : dt;
   f.x += (f.dir * 230 + cur.fishVx) * adt; f.y += (DEPTH_Y[sp.depth] - f.y) * adt * 0.8;
   f.fleeT -= dt; if (f.fleeT <= 0) f.state = 'swim';
  } else {
   f.state = 'swim';
   f.wanderT -= dt;
   if (f.wanderT <= 0) { f.wanderT = rng.range(2.5, 6); if (rng() < 0.4) { f.dir *= -1; f.bank = f.dir * 0.38; } }
   f.x += (f.dir * f.speed * swimGait(bh, G.time, f.phase) + cur.fishVx) * (reduced ? dt * 0.25 : dt);
   f.y += (DEPTH_Y[sp.depth] + Math.sin(G.time * 0.6 + f.phase) * 26 - f.y) * dt * 0.5;
  }
  if (f.x < 345) { f.x = 345; if (f.dir < 0) f.bank = 0.38; f.dir = 1; }
  if (f.x > 1115) { f.x = 1115; if (f.dir > 0) f.bank = -0.38; f.dir = -1; }
  f.y = clamp(f.y, SURFACE + 42, 636);
  f.vx = dt > 0 ? (f.x - px) / dt : 0; f.vy = dt > 0 ? (f.y - py) / dt : 0;
  f.bank = (f.bank || 0) * max(0, 1 - dt * 2.6);
 }
}
function updateRings(dt) {
 for (const r of G.rings) {
  r.r += dt * 330;
  for (const f of G.fish) {
   if (r.hit.has(f) || f.state === 'hooked') continue;
   const d = Math.hypot(f.x - r.x, f.y - r.y);
   if (ringHits(d, r.r, r.max)) {
    r.hit.add(f);
    f.reveal = 1; f.reactT = 2.4;
    const behavior = SPECIES[f.sp].behavior, react = ringReaction(behavior, d, gFx('bell'), gFx('bait'));
    if (react === 'approach') { f.state = 'approach'; f.interest = behavior === 'lazy' ? 0.8 : behavior === 'shy' ? 0.9 : 1; }
    else if (react === 'flee') { f.state = 'flee'; f.fleeT = 1.1; f.dir = f.x >= r.x ? 1 : -1; }
    bubbles(f.x, f.y, 3);
   }
  }
 }
 G.rings = G.rings.filter(r => r.r < r.max + 30);
}
function update(dt) {
 G.time += dt * (reduced ? 0.12 : 1);
 const held = toastHeld(G.mode, G.panel, G.paused);
 if (G.toast && !held) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
 if (!held) G.toasts = ageToasts(G.toasts, dt);
 if (!G.toast && G.toasts.length && !held) {
  G.toast = G.toasts.shift();
  if (G.toasts.length) G.toast.t = min(G.toast.t, G.toast.medal ? 2.4 : 1.5);
  if (G.toast.sound) audio.fanfare(false);
 }
 G.dailyT += dt;
 if (G.dailyT > 5 && G.mode !== 'duel' && G.mode !== 'bite') { G.dailyT = 0; const today = localDateStr();
  if (today !== G.daily.date) { G.daily = pinDaily(save,today); persist();
   toast(`New Daily Tide: catch a ${SPECIES[G.daily.sp].name} at ${PHASES[G.daily.phase].name}.`, 4); } }
 if (G.flash) G.flash.a -= dt * 0.9;
 for (const p of G.particles) {
  p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.life -= dt * 0.9;
 }
 G.particles = G.particles.filter(p => p.life > 0 && p.y < H + 10);
 for (const r of G.ripples) r.t += dt; G.ripples = G.ripples.filter(r => r.t < 1.1);
 G.inputLockT = max(0, G.inputLockT - dt);
 G.landT = max(0, G.landT - dt * 0.8);
 if (G.golden && !G.paused && !G.shot) { G.golden.t = max(0,G.golden.t - dt);
  if (goldenExpired(G.golden,G.mode)) endGolden(); } // panel time counts too
 if (G.shot || G.paused || G.panel) return;
 audio.musicTick(performance.now() / 1000);
 G.ringCooldown = max(0, G.ringCooldown - dt);
 G.tideT = max(0, G.tideT - dt);
 G.quietT += dt;
 updateRings(dt);
 updateFish(dt);
 if (G.mode === 'aim') {
  const ax = (G.keys.ArrowRight ? 420 : 0) - (G.keys.ArrowLeft ? 420 : 0);
  const ay = (G.keys.ArrowDown ? 300 : 0) - (G.keys.ArrowUp ? 300 : 0);
  G.aimPoint.x = clamp(G.aimPoint.x + ax * dt, 380, 1110);
  G.aimPoint.y = clamp(G.aimPoint.y + ay * dt, 248, 622);
 } else if (G.mode === 'cast') {
  const c = G.castAnim; c.t += dt / 0.72;
  const u = min(1, c.t);
  G.lure.x = c.fromX + (c.toX - c.fromX) * u;
  G.lure.y = c.fromY + (SURFACE - c.fromY) * u - Math.sin(u * Math.PI) * 110;
  if (!reduced && G.particles.length < 240) G.particles.push({ x: G.lure.x, y: G.lure.y + 8, vx: -30, vy: 26, r: 2.6, life: 0.55, color: '#ffe9a8', grav: 0 });
  if (u >= 1) { G.mode = 'lure'; G.quietT = 0.8; G.lure.y = SURFACE + 14; ripple(G.lure.x, 1.5); ripple(G.lure.x, 1); splash(G.lure.x, SURFACE, 18); audio.splash(1); }
 } else if (G.mode === 'lure') {
  const kx = (G.keys.ArrowRight ? 1 : 0) - (G.keys.ArrowLeft ? 1 : 0);
  const ky = (G.keys.ArrowDown ? 1 : 0) - (G.keys.ArrowUp ? 1 : 0);
  if (kx || ky) { G.lure.x += kx * 300 * dt; G.lure.y += ky * 300 * dt; G.mouse.x = G.lure.x; G.mouse.y = G.lure.y; }
  else {
   const dx = G.mouse.x - G.lure.x, dy = G.mouse.y - G.lure.y, d = Math.hypot(dx, dy);
   if (d > 4) { const step = min(d, 330 * dt); G.lure.x += dx / d * step; G.lure.y += dy / d * step; }
  }
  const cur = currentAt(save.spot, save.phase, gearPower('bell'), gearPower('bait'));
  const drifted = applyDrift(G.lure.x, G.lure.y, driftVx(cur.vx, gFx('bell'), G.tideT), dt, { x0: 330, x1: 1120, y0: SURFACE + 26, y1: 630 });
  G.lure.x = drifted.x; G.lure.y = drifted.y;
  if (rng() < dt * 2.2) bubbles(G.lure.x, G.lure.y, 1);
  if (G.lure.y < SURFACE + 72 && rng() < dt * 2.4) ripple(G.lure.x, 0.7);
 } else if (G.mode === 'bite') {
  G.biteT += dt;
  G.hooked.x = G.hookedFish.x + Math.sin(G.time * 22) * 5;
  G.hooked.y = G.hookedFish.y + Math.cos(G.time * 19) * 4;
  if (G.biteT > 0.95) {
   toast(`Too slow - it spat the bell out. -${estValue(SPECIES[G.hookedFish.sp])}c missed.`);
   G.combo = 1; G.hookedFish.state = 'flee'; G.hookedFish.fleeT = 1.4;
   G.hookedFish = null; G.mode = 'aim';
  }
 } else if (G.mode === 'duel') {
  const d = stepDuel(G.duel, G.holding, dt, rng);
  if (d.state === 'warn' && G.prevDuelState === 'calm') audio.surgeWarn(d.big);
  if (d.state === 'calm' && G.prevDuelState === 'warn' && d.feintT > 0) audio.feint();
  G.prevDuelState = d.state;
  const f = G.hookedFish;
  G.hooked.x = 324 + clamp(d.dist, 0, 1.2) * 690;
  G.hooked.y = clamp(f.y + Math.sin(G.time * (d.state === 'surge' ? 9 : 3.4)) * (d.state === 'surge' ? 26 : 10), SURFACE + 36, 632);
  if (d.state === 'surge' && !reduced && rng() < dt * 26 && G.particles.length < 240)
   G.particles.push({ x: G.hooked.x, y: G.hooked.y - 14, vx: rng.range(-330, -170), vy: rng.range(-190, -40), r: rng.range(1.6, 3.6), life: 0.6, color: '#dff4ff', grav: 520 });
  if (G.holding) {
   G.reelClickT -= dt;
   if (G.reelClickT <= 0) { audio.reelClick(); G.reelClickT = 0.09; }
   if (rng() < dt * 6) bubbles(G.hooked.x, G.hooked.y, 2);
  }
  audio.creak(d.tension, G.holding);
  if (d.result) endDuel(d.result);
 }
}
function toGame(e) {
 const r = canvas.getBoundingClientRect();
 return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
const on = window.addEventListener.bind(window);
canvas.addEventListener('pointermove', (e) => {
 const p = toGame(e); G.mouse = p;
 if (G.mode === 'aim') G.aimPoint = { x: clamp(p.x, 380, 1110), y: clamp(p.y, 248, 622) };
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
 if (e.button !== 0) return; // right/middle click never casts, buys or reels
 const p = toGame(e); G.mouse = p; G.focusVisible = false;
 if (G.mode === 'aim') G.aimPoint = { x: clamp(p.x, 380, 1110), y: clamp(p.y, 248, 622) };
 const btn = (G.mode === 'bite' || G.mode === 'duel') ? null
  : [...G.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
 if (btn) { doButton(btn.action); return; }
 G.ptrs.add(e.pointerId); G.ptrHold = true; G.holding = !G.paused && !G.panel;
 if (G.mode === 'lure' && e.pointerType !== 'mouse') G.tap = { x: p.x, y: p.y, t: performance.now() };
 else if (G.mode !== 'duel') primaryAction();
});
const dropHold = () => { G.keys = {}; G.ptrs.clear(); G.tap = null; G.ptrHold = G.holding = false; audio.creak(0, false);
 if (G.mode === 'duel' || G.mode === 'bite') G.paused = true; };
for (const ev of ['pointerup', 'pointercancel']) on(ev, (e) => { G.ptrs.delete(e.pointerId);
 G.ptrHold = G.ptrs.size > 0; G.holding = G.ptrHold || !!G.keys.Space;
 if (ev === 'pointerup' && G.tap && G.mode === 'lure' && !G.panel && !G.paused) { const p = toGame(e);
  if (performance.now() - G.tap.t < 400 && Math.hypot(p.x - G.tap.x, p.y - G.tap.y) < 16) ring(); }
 G.tap = null; });
on('blur', dropHold);
document.addEventListener('visibilitychange', () => { audio.setHidden(document.hidden); if (document.hidden) dropHold(); });
on('keydown', (e) => {
 if (e.repeat) { G.keys[e.code] = true; return; }
 G.keys[e.code] = true;
 if (e.code === 'Tab') {
  e.preventDefault();
  const list = (G.mode === 'bite' || G.mode === 'duel') ? [] : G.buttons.filter(b => modalAllows(G.panel, b.action) &&
   (!G.paused || b.action === 'resume' || b.action === 'mute'));
  const fi = nextFocus(list.findIndex(b => b.action === G.focusAction), list.length, e.shiftKey ? -1 : 1);
  G.focusAction = list[fi] ? list[fi].action : null;
  G.focusVisible = true;
  if (G.focusAction) say(`Button: ${focusLabel(G.focusAction)}`);
 }
 else if (e.code === 'Space') { e.preventDefault(); G.holding = !G.paused && !G.panel; G.focusVisible = false; if (G.mode !== 'duel') primaryAction(); }
 else if (e.code === 'Escape') {
  if (G.panel) closePanel();
  else { G.paused = !G.paused; if (G.paused) { G.holding = false; audio.creak(0, false); }
   else G.holding = !!(G.keys.Space || G.ptrHold); } // fresh press to hook
 }
 else if (e.code === 'KeyM') toggleMute();
 else if (e.code === 'KeyH') {
  if (G.panel === 'help') G.panel = null;
  else if (!G.paused && canOpenPanel(G.mode)) { G.panel = 'help'; G.holding = false; }
  else toast('Land this fish first!');
 }
 else if (/^(Digit|Numpad)[1-8]$/.test(e.code)) setSpot(+e.code.slice(-1) - 1);
 else if (e.code === 'Enter') {
  const btn = G.buttons.find(b => b.action === G.focusAction);
  if (btn && G.focusVisible) doButton(btn.action);
  else if (!G.paused && G.mode === 'caught' && G.landT <= 0.45) { G.mode = 'aim'; G.inputLockT = 0.28; }
  else if (G.mode === 'title') primaryAction();
 }
});
on('keyup', (e) => {
 G.keys[e.code] = false;
 if (e.code === 'Space') G.holding = !!G.ptrHold;
});
function stageShot(name) {
 const ringAt = (x, y, r, max) => G.rings.push({ x, y, r, max, hit: new Set() });
 const put = (sp, x, y, dir, reveal, react = 0, scale = 1.1) =>
  G.fish.push({ sp, x, y, dir, speed: 26, scale, phase: x * 0.01, reveal, reactT: react, state: 'swim', interest: 0, nibbleT: 0, wanderT: 9, bank: 0, vx: dir * 26, vy: 0 });
 // One staged save for all shots (42 known).
 save.coins = 3240; save.bestGolden = 1240;
 save.unlocked = [...Array(7).fill(true), false];
 const st = save.stats; let caught = 0, crowns = 0;
 for (let i = 0; i < 42; i++) { const sp = SPECIES[i], p = i === 17 ? 0.911 : 0.55 + ((i * 37) % 40) / 100;
  const count = sp.rarity === 'common' ? 3 + i % 3 : sp.rarity === 'fine' ? 2 + i % 2 : sp.rarity === 'rare' ? 1 + i % 2 : 1;
  save.journal[i] = { count, bestKg: i === 17 ? 7.6 : +(sp.kg[0] + p * (sp.kg[1] - sp.kg[0])).toFixed(2), trophy: p >= 0.88 };
  caught += count; crowns += p >= 0.88;
  if (sp.rarity === 'legendary' || sp.rarity === 'rare') st[sp.rarity] += count;
  if (sp.behavior === 'shy' || sp.behavior === 'bold') st[sp.behavior] += count; }
 save.totalCaught = caught; save.casts = caught + 11;
 Object.assign(st, { trophy: crowns + 2, night: 24, strong: 11, orders: 12, sold: 5200,
  perfect: 11, feint: 1, combo: 8, goldenFish: 10, daily: 5, phases: [0, 1, 2, 3] });
 save.ledger = [[12,0.72],[15,1.84],[13,0.41],[16,1.26],[17,7.6],[14,0.12]]
  .map(([sp,kg]) => ({ sp, kg, value: catchValue(SPECIES[sp],kg), grade: gradeOf(SPECIES[sp],kg).id }));
 save.owned.push('rod2', 'rod5', 'bel2', 'bai2', 'bai5', 'bai3', 'rod3', 'rod8', 'bai8');
 save.equipped.rod = 'rod8'; save.equipped.bait = 'bai8';
 ensureOrders();
 if (name === 'cover') {
  save.spot = 1; save.phase = 2; G.mode = 'duel';
  put(6, 520, 330, 1, 1, 2); put(7, 1046, 560, -1, 0.9, 2); put(8, 430, 470, 1, 0.85, 2);
  put(9, 1030, 292, -1, 0.25); put(6, 700, 610, 1, 0.15);
  put(11, 880, 430, -1, 1, 0, 1.55);
  const f = G.fish[G.fish.length - 1]; f.state = 'hooked'; f.speed = 0; f.vx = 0; G.hookedFish = f; G.hooked = { x: 880, y: 430 };
  G.duel = newDuel(SPECIES[11], 1.7, 0.68, 33, 'bane'); G.duel.tension = 76; G.duel.state = 'surge'; G.duel.big = true; G.duel.surgeFor = 1.4; G.holding = true;
  G.ripples.push({ x: 880, t: 0.25, big: 1.5 }, { x: 880, t: 0.6, big: 1 });
  for (let i = 0; i < 22; i++) G.particles.push({ x: 880 - i * 9, y: 416 - (i % 5) * 9, vx: -240, vy: -80, r: 2.4, life: 0.9, color: '#dff4ff', grav: 300 });
  ringAt(640, 450, 168, 300);
  G.combo = 3; save.orders = [{ sp: 11, count: 2, bonus: 340, got: 1 }, { sp: 9, count: 2, bonus: 140, got: 1 }, { sp: 6, count: 3, bonus: 70, got: 2 }];
 } else if (name === 'ring') {
  save.spot = 6; save.phase = 2; G.mode = 'lure';
  G.lure = { x: 760, y: 430 }; G.mouse = { x: 760, y: 430 }; G.ringCooldown = 0.8;
  put(41, 980, 470, -1, 1, 2, 1.35); put(36, 560, 330, 1, 1, 2, 1.3); put(39, 600, 540, 1, 1, 2, 1.2);
  put(37, 1010, 320, 1, 0.9, 2, 1.35); put(40, 1080, 600, -1, 0.3); put(38, 430, 600, 1, 0.12);
  ringAt(760, 430, 215, 320);
  G.ripples.push({ x: 760, t: 0.3, big: 1.5 }, { x: 760, t: 0.65, big: 1 });
  for (let i = 0; i < 18; i++) { const u = i / 18; G.particles.push({ x: 278 + (760 - 278) * u, y: 150 + (SURFACE - 150) * u - Math.sin(u * Math.PI) * 110 + 10, vx: -20, vy: 10, r: 2.6, life: 0.95, color: '#ffe9a8', grav: 0 }); }
 } else if (name === 'journal' || name === 'tales' || name === 'catch') {
  save.spot = 2; save.phase = 1; G.mode = 'aim';
  G.panel = name === 'catch' ? 'ledger' : name; spawnFish();
  if (name === 'catch') G.toast = { text: 'TROPHY! Verdant Saint - 7.60 kg - journal best!', t: 99 };
 } else if (name === 'night') {
  save.spot = 5; save.phase = 3; G.mode = 'lure';
  save.unlocked = Array(8).fill(true);
  G.lure = { x: 700, y: 500 }; G.mouse = { x: 700, y: 500 }; G.ringCooldown = 0.8;
  put(35, 940, 540, -1, 1, 2, 1.5); put(30, 520, 590, 1, 1, 2, 1.25); put(32, 480, 360, 1, 0.9, 2, 1.2);
  put(33, 1065, 350, -1, 0.35); put(31, 1040, 610, -1, 0.2);
  ringAt(700, 500, 240, 340);
 } else if (name === 'leap') {
  save.spot = 1; save.phase = 2; G.mode = 'caught'; G.landT = 0.55;
  G.leap = { x: 760, y: 430, sp: 11, scale: 1.4 };
  G.lastCatch = { sp: 11, kg: 7.2, value: catchValue(SPECIES[11], 7.2), isNew: false, perfect: true, grade: gradeOf(SPECIES[11], 7.2).id };
  put(6, 520, 330, 1, 1, 2); put(9, 1030, 470, -1, 0.9, 2);
  G.ripples.push({ x: 760, t: 0.3, big: 1.5 });
 } else if (name === 'moon') {
  save.spot = 7; save.phase = 3; G.mode = 'lure';
  save.unlocked = Array(8).fill(true);
  G.lure = { x: 720, y: 460 }; G.mouse = { x: 720, y: 460 }; G.ringCooldown = 0.8;
  put(47, 960, 470, -1, 1, 2, 1.4); put(43, 540, 330, 1, 1, 2, 1.25); put(45, 580, 540, 1, 1, 2, 1.2);
  put(42, 1020, 320, 1, 0.9, 2, 1.3); put(46, 1075, 610, -1, 0.3); put(44, 430, 460, 1, 0.12);
  ringAt(720, 460, 225, 330);
 }
 save.stats.visited = save.unlocked.flatMap((u, i) => u ? [i] : []);
 G.daily = pinDaily(save,localDateStr());
 awardMedals(save); awardTales(save);
}
window.__tidebell = () => ({
 mode: G.mode, panel: G.panel, paused: G.paused, reduced: G.reduced,
 coins: save.coins, spot: save.spot, phase: save.phase, casts: save.casts,
 totalCaught: save.totalCaught, combo: G.combo, muted: save.muted,
 ledger: save.ledger.map(c => ({ ...c })), owned: [...save.owned], equipped: { ...save.equipped }, particles: G.particles.length,
 unlocked: [...save.unlocked], orders: save.orders.map(o => ({ ...o })),
 golden: G.golden ? { ...G.golden } : null, bestGolden: save.bestGolden,
 medals: [...save.medals], medalTotal: MEDALS.length, tales: [...save.tales], collection: collection(save),
 stats: { ...save.stats, visited: [...save.stats.visited], phases: [...save.stats.phases] },
 daily: { ...G.daily, done: save.daily.date === G.daily.date },
 toast: G.toast ? G.toast.text : null, toastQueue: G.toasts.length,
 lure: { ...G.lure }, ringCd: G.ringCooldown, aim: { ...G.aimPoint }, biteT: G.biteT, holding: G.holding, landT: G.landT, tideT: G.tideT, leap: !!G.leap,
 duel: G.duel ? { tension: G.duel.tension, state: G.duel.state, dist: G.duel.dist, result: G.duel.result, big: G.duel.big, feintT: G.duel.feintT } : null,
 lastCatch: G.lastCatch ? { ...G.lastCatch } : null,
 fish: G.fish.map(f => ({ sp: f.sp, x: f.x, y: f.y, state: f.state, behavior: SPECIES[f.sp].behavior, reveal: f.reveal })),
 buttons: G.buttons.map(b => ({ ...b })),
 focusAction: G.focusAction, focusVisible: G.focusVisible,
 audio: { ctxState: audio.ctx ? audio.ctx.state : 'none', gain: audio.master ? audio.master.gain.value : null },
});
ensureOrders();
if (SHOT) stageShot(SHOT); else spawnFish();
const panelParam = params.get('panel');
if (panelParam) { G.mode = 'aim'; G.panel = panelParam; }
say('Tidebell. Ring the deep, read the surge. Start fishing to play.');
let last = performance.now();
function frame(now) {
 const dt = min(0.05, (now - last) / 1000);
 last = now;
 update(dt);
 const d = Math.min(2, window.devicePixelRatio || 1);
 if (d !== DPR) { DPR = d; canvas.width = W * d; canvas.height = H * d; }
 ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
 render(ctx, G);
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
