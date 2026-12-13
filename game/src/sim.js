import { SPECIES,RARITY,ORDERS,GEAR,SPOTS,PHASES,MEDALS,TALES } from './data.js';
const { max,min } = Math;
const fail = (reason,x = {}) => ({ ok: false,reason,...x }); // uniform refusal shape
// ---- deterministic rng, gear mechanisms, catch math ----
export function makeRng(seed) {
 let s = (seed >>> 0) || 1;
 const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
 next.range = (a,b) => a + next() * (b - a);
 next.int = (a,b) => Math.floor(next.range(a,b + 1));
 return next;
}
export const FX = { swift:{reel:1.25,tension:1.05},sonar:{ring:1.35},sage:{green:86},
 anchor:{surge:0.94,run:0.85},crit:{crit:2,combo:2},deep:{deep:1},bane:{fatigue:10},
 brass:{},echo:{reveal:2},lull:{calm:1},tide:{drift:1.8,pulse:2},
 glow:{night:1},honey:{curious:1},blood:{bold:1},still:{shy:1},
 luck:{luck:1,size:0.25},feast:{size:0.5},charm:{charm:1} };
Object.setPrototypeOf(FX,null);
export const revealRate = (bellFx,power = 1) => 1 / (5.5 * (power || 1) * (fxMods(bellFx).reveal || 1));
export const calmRadius = (behavior,bellFx) =>
 (behavior === 'shy' ? 125 : 78) * (fxMods(bellFx).calm ? 1.55 : 1);
export function ringReaction(behavior,dist,bellFx,baitFx) {
 if (behavior === 'curious' || behavior === 'bold') return 'approach';
 if (behavior === 'shy') return fxMods(bellFx).calm || baitFx === 'still' ? 'approach' : 'flee';
 return dist < (fxMods(bellFx).calm ? 230 : 150) ? 'approach' : 'stay';
}
export const driftVx = (vx,bellFx,tideT = 0) => {
 const m = fxMods(bellFx);
 return tideT > 0 && m.pulse ? -vx * 0.6 : vx / (m.drift || 1);
};
export const fxMods = (fx) => FX[fx] || {};
export const gearFx = (id) => (GEAR.find(g => g.id === id) || {}).fx || '';
export function rollWeight(sp,rng,bias = 0) {
 const t = Math.pow(rng(),max(0.7,1.6 - (bias || 0)));
 return +(sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t).toFixed(2);
}
export const GRADES = [
 { id: 'S',label: 'S',name: 'Small',mult: 1.00,icon: 'fish' },
 { id: 'M',label: 'M',name: 'Medium',mult: 1.05,icon: 'fish' },
 { id: 'L',label: 'L',name: 'Large',mult: 1.15,icon: 'star' },
 { id: 'TROPHY',label: 'TROPHY',name: 'Trophy',mult: 1.35,icon: 'crown' },
];
export function gradeOf(sp,kg) {
 const span = sp.kg[1] - sp.kg[0];
 const p = span > 0 ? max(0,min(1,(kg - sp.kg[0]) / span + 1e-9)) : 0;
 return p >= 0.88 ? GRADES[3] : p >= 0.65 ? GRADES[2] : p >= 0.35 ? GRADES[1] : GRADES[0];
}
export function catchValue(sp,kg,mul = 1) {
 const mid = (sp.kg[0] + sp.kg[1]) / 2;
 return max(3,Math.round(RARITY[sp.rarity].base * (0.55 + 0.75 * ((+kg || sp.kg[0]) / mid)) * gradeOf(sp,kg).mult * (mul > 0 ? mul : 1)));
}
// Mean catchValue over the real rollWeight law (t = u^e). The price tag
// quotes this, not midpoint weight, which overstates ~9% (heavy = rarer).
export function expectedCatchValue(sp,bias = 0,mul = 1) {
 const e = max(0.7,1.6 - (bias || 0)); let sum = 0;
 for (let i = 0; i < 48; i++) {
  const t = Math.pow((i + 0.5) / 48,e);
  sum += catchValue(sp,sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t,mul);
 }
 return Math.round(sum / 48);
}
export const addCoins = (save,n) => { save.coins = min(1e9,(save.coins || 0) + n); }; // coin cap
export const TIDE_FACTOR = [0.80,0.55,1.00,1.15];
export function currentAt(spotIdx,phaseIdx,bellPower = 1,baitPower = 1) {
 const spot = SPOTS[max(0,min(SPOTS.length - 1,spotIdx | 0))];
 const phase = ((phaseIdx | 0) % 4 + 4) % 4;
 const [dir,strength] = spot.cur;
 const flow = strength * TIDE_FACTOR[phase];
 const vx = dir * flow * 46 / (0.75 + 0.25 * max(0.2,bellPower || 1));
 const fishVx = dir * flow * 46 * 0.38 / (0.80 + 0.20 * max(0.2,baitPower || 1));
 const label = flow < 0.35 ? 'gentle' : flow < 0.65 ? 'moderate' : 'strong';
 return { dir,strength,flow,vx,fishVx,label,arrow: dir > 0 ? '\u2192' : '\u2190' };
}
export function tideForecast(spotIdx,phaseIdx) {
 const phase = ((phaseIdx | 0) % 4 + 4) % 4,next = (phase + 1) % 4;
 const now = TIDE_FACTOR[phase],then = TIDE_FACTOR[next];
 const trend = then < now - 0.02 ? 'easing' : then > now + 0.02 ? 'building' : 'steady';
 return { phase,next,nextName: PHASES[next].name,trend,
  current: currentAt(spotIdx,phase),nextCurrent: currentAt(spotIdx,next) };
}
export function applyDrift(x,y,vx,dt,bounds) {
 return { x: max(bounds.x0,min(bounds.x1,x + vx * dt)),y: max(bounds.y0,min(bounds.y1,y)) };
}
export const ringHits = (dist,r,max) => dist <= max && Math.abs(dist - r) < 34;
export const canBite = (mode,panel,paused) => mode === 'lure' && !panel && !paused;
export function pickSpecies(spotIdx,phaseIdx,baitPower,rng,opts = {}) {
 spotIdx = max(0,min(7,spotIdx | 0)); baitPower = max(0.2,min(3,baitPower || 1)); opts = opts || {};
 const pool = SPECIES.map((sp,i) => ({ sp,i })).filter(({ sp }) => sp.spot === spotIdx);
 const legMult = 1 + 0.10 * max(0,baitPower - 1);
 let total = 0,spill = 0;
 const weights = pool.map(({ sp,i }) => {
  let w = RARITY[sp.rarity].weight;
  if (!sp.phases.includes(phaseIdx)) w *= sp.rarity === 'legendary' ? 0.03 : 0.12;
  if (opts.rodFx === 'deep' && sp.rarity !== 'legendary' && sp.depth === 2) w *= 1.8;
  if (opts.baitFx === 'glow' && phaseIdx === 3 && sp.rarity !== 'common') w *= 1.6;
  if (opts.baitFx === 'honey' && sp.rarity !== 'legendary' && sp.behavior === 'curious') w *= 2.0;
  if (opts.baitFx === 'blood' && sp.rarity !== 'legendary' && sp.behavior === 'bold') w *= 1.9;
  if (opts.baitFx === 'still' && sp.rarity !== 'legendary' && sp.behavior === 'shy') w *= 1.7;
  if (opts.baitFx === 'luck' && sp.rarity === 'rare') w *= 1.7;
  if (opts.baitFx === 'charm' && i === opts.target) w *= 7;
  if (sp.rarity === 'rare') w *= baitPower;
  else if (sp.rarity === 'legendary') { spill += w * (baitPower - legMult); w *= legMult; }
  total += w; return w;
 });
 pool.forEach(({ sp },k) => { if (sp.rarity === 'rare') { weights[k] += spill; total += spill; } });
 const legK = pool.findIndex(({ sp }) => sp.rarity === 'legendary');
 const capW = 0.016 / 0.984 * (total - weights[legK]);
 if (weights[legK] > capW) {
  const excess = weights[legK] - capW; weights[legK] = capW;
  pool.forEach(({ sp },k) => { if (sp.rarity === 'rare') weights[k] += excess; });
 }
 let r = rng() * total;
 for (let k = 0; k < pool.length; k++) { r -= weights[k]; if (r <= 0) return pool[k].i; }
 return pool[pool.length - 1].i;
}
export function ensureVariety(indices,spotIdx,phaseIdx) {
 const out = indices.filter(i => SPECIES[i] && SPECIES[i].spot === spotIdx);
 const present = new Set(out);
 if (present.size >= 3) return out;
 const rank = { common: 0,fine: 1,rare: 2,legendary: 3 };
 const missing = SPECIES.map((sp,i) => ({ sp,i }))
  .filter(({ sp,i }) => sp.spot === spotIdx && !present.has(i) && sp.rarity !== 'legendary')
  .sort((a,b) => (b.sp.phases.includes(phaseIdx) ? 1 : 0) - (a.sp.phases.includes(phaseIdx) ? 1 : 0)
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
export function newDuel(sp,rodPower,startDist = 1,currentVx = 0,rodFx = '') {
 return {
  sp,rodPower: max(0.2,min(3,rodPower || 1)),m: fxMods(rodFx),dist: max(0.05,min(1.2,startDist || 1)),tension: 30,vel: 0,state: 'calm',tState: 0,t: 0,fatigue: 0,
  calmFor: 1.4,slack: 0,result: null,surgeDir: 1,
  big: false,power: 1,feint: false,feintT: 0,nextBig: false,warns: 0,
  current: max(-60,min(60,currentVx || 0)),
 };
}
export function stepDuel(d,holding,dt,rng) {
 if (d.result) return d;
 dt = max(0,min(0.05,dt || 0));
 if (d.tension >= 100) { d.result = 'snapped'; return d; }
 d.tState += dt;
 d.t = (d.t || 0) + dt;
 d.feintT = max(0,d.feintT - dt);
 d.fatigue = max(0,min(1,(d.t - ((d.m && d.m.fatigue) || 15)) / 6));
 const fight = d.sp.fight * (1 - 0.55 * d.fatigue);
 if (d.state === 'calm' && d.tState >= d.calmFor) {
  d.state = 'warn'; d.tState = 0; d.warns++;
  const forcedBig = d.nextBig; d.nextBig = false;
  d.big = forcedBig || rng() < 0.30 + fight * 0.18;
  d.power = d.big ? 1.30 + fight * 0.25 : 0.72 + fight * 0.20;
  const feintP = (d.sp.rarity === 'legendary' || d.sp.rarity === 'rare' ? 0.30 : 0) * (1 - 0.7 * d.fatigue);
  d.feint = !forcedBig && d.warns > 1 && rng() < feintP;
  if (d.feint) { d.big = false; d.power = 0.72 + fight * 0.20; }
 } else if (d.state === 'warn' && d.tState >= 0.6) {
  d.tState = 0;
  if (d.feint) {
   d.state = 'calm'; d.feint = false; d.feintT = 0.9; d.nextBig = true; d.feintSeen = true;
   d.calmFor = 0.55 + rng() * 0.35;
  } else {
   d.state = 'surge';
   d.surgeFor = (0.85 + fight * 0.55) * (d.big ? 1.18 : 0.9);
  }
 } else if (d.state === 'surge' && d.tState >= d.surgeFor) {
  d.state = 'calm'; d.tState = 0;
  d.calmFor = max(0.7,1.75 - fight * 0.95) * (0.75 + rng() * 0.6);
 }
 const surging = d.state === 'surge';
 const rodEff = Math.sqrt(d.rodPower);
 let target;
 if (holding) {
  const eff = d.tension > ((d.m && d.m.green) || 78) ? 0.45 : 1;
  d.dist -= dt * 0.185 * (0.82 + 0.18 * d.rodPower) * eff * (1 + 0.55 * d.fatigue) * ((d.m && d.m.reel) || 1);
  target = (20 + fight * 24 + (surging ? (40 + fight * 48) * d.power * ((d.m && d.m.surge) || 1) : 0)) / Math.pow(rodEff,0.35) * ((d.m && d.m.tension) || 1);
 } else {
  target = -46;
  if (surging) d.dist += dt * (0.045 + fight * 0.075) * (d.big ? 1.25 : 0.9) * ((d.m && d.m.run) || 1);
  else d.dist += dt * 0.006;
 }
 const tau = 0.04 + fight * 0.08;
 d.vel += (target - d.vel) * (1 - Math.exp(-dt / tau));
 d.dist += d.current * dt * 0.00028 * (holding ? 0.35 : 1);
 d.tension = max(0,min(112,d.tension + d.vel * dt));
 if (d.tension < 8) { d.slack += dt; } else d.slack = max(0,d.slack - dt * 2);
 if (d.tension >= 100) d.result = 'snapped';
 else if (d.slack > 1.9) d.result = 'slipped';
 else if (d.dist > 1.25) d.result = 'escaped';
 else if (d.dist <= 0.04) d.result = 'landed';
 return d;
}
// ---- collection progress: medals, tales, 96 total ----
export function medalValue(save,stat) {
 const s = (save && save.stats) || {};
 if (stat === 'caught') return save.totalCaught || 0;
 if (stat === 'journal') return Object.keys(save.journal || {}).length;
 if (stat === 'golden') return save.bestGolden || 0;
 if (stat === 'gear') return (save.owned || []).length;
 if (stat === 'spots') return (s.visited || []).length;
 if (stat === 'phases') return (s.phases || []).length;
 if (stat === 'combo') return max(1,s.combo || 1);
 if (stat === 'medals') return (save.medals || []).length;
 return s[stat] || 0;
}
const progressOf = (raw,target) => {
 raw = max(0,Math.floor(raw) || 0);
 return { value: min(raw,target),raw,target,done: raw >= target };
};
export const medalProgress = (save,medal) =>
 medal ? progressOf(medalValue(save,medal.stat),medal.target) : progressOf(0,1);
const awardAll = (save,key,items,progress) => {
 if (!Array.isArray(save[key])) save[key] = [];
 const fresh = items.filter(it => !save[key].includes(it.id) && progress(save,it).done);
 for (const it of fresh) save[key].push(it.id);
 return fresh;
};
export const awardMedals = (save) => awardAll(save,'medals',MEDALS,medalProgress);
export function taleValue(save,stat) {
 const j = Object.entries((save && save.journal) || {});
 if (stat === 'spot6') { const c = [0,0,0,0,0,0,0,0];
  for (const [k] of j) if (SPECIES[+k]) c[SPECIES[+k].spot]++;
  return max(...c); }
 if (stat === 'trophySp') return j.filter(([,v]) => v && v.trophy).length;
 if (stat === 'legSp') return j.filter(([k]) => SPECIES[+k] && SPECIES[+k].rarity === 'legendary').length;
 return medalValue(save || {},stat);
}
export const taleProgress = (save,tale) =>
 tale ? progressOf(taleValue(save,tale.stat),tale.target) : progressOf(0,1);
export const awardTales = (save) => awardAll(save,'tales',TALES,taleProgress);
export function collection(save) {
 const journal = Object.keys((save && save.journal) || {}).length;
 const medals = ((save && save.medals) || []).length,tales = ((save && save.tales) || []).length;
 const got = journal + medals + tales,total = SPECIES.length + MEDALS.length + TALES.length;
 const pct = (a,b) => Math.round(a / b * 100);
 return { journal,medals,tales,got,total,pct: pct(got,total),
  journalPct: pct(journal,SPECIES.length),medalsPct: pct(medals,MEDALS.length),talesPct: pct(tales,TALES.length) };
}
export function localDateStr(d = new Date()) {
 const p = (n) => String(n).padStart(2,'0');
 return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const DBONUS = { common: 120,fine: 200,rare: 350 };
export function dailyTide(dateStr,unlocked) {
 let h = 2166136261;
 for (const ch of String(dateStr)) h = Math.imul(h ^ ch.charCodeAt(0),16777619);
 const rng = makeRng(h >>> 0);
 const open0 = Array.isArray(unlocked)
  ? unlocked.map((u,i) => u && i < SPOTS.length ? i : -1).filter(i => i >= 0) : [];
 const open = open0.length ? open0 : [0];
 const pool = SPECIES.map((sp,i) => i)
  .filter(i => open.includes(SPECIES[i].spot) && SPECIES[i].rarity !== 'legendary');
 const sp = pool[rng.int(0,pool.length - 1)];
 const phases = SPECIES[sp].phases,phase = phases[rng.int(0,phases.length - 1)];
 const bonus = DBONUS[SPECIES[sp].rarity];
 return { date: String(dateStr),sp,spot: SPECIES[sp].spot,phase,bonus };
}
// The day's target is pinned on first sight: unlocking a spot later that
// day must not move the advertised fish (or relabel a done chip).
export function pinDaily(save,dateStr) {
 const p = save && save.daily && save.daily.pin;
 if (typeof p === 'string') { const [d,sp,ph] = p.split(':');
  if (d === dateStr && SPECIES[+sp] && SPECIES[+sp].rarity !== 'legendary'
   && SPECIES[+sp].phases.includes(+ph))
   return { date: dateStr,sp: +sp,spot: SPECIES[+sp].spot,phase: +ph,
    bonus: DBONUS[SPECIES[+sp].rarity] }; }
 const daily = dailyTide(dateStr,save && save.unlocked);
 if (save) { save.daily = save.daily || { date: '' };
  save.daily.pin = `${dateStr}:${daily.sp}:${daily.phase}`; }
 return daily;
}
export function claimDaily(save,spIdx,spotIdx,phaseIdx,dateStr) {
 const daily = pinDaily(save,dateStr);
 if (!save) return fail('miss',{ daily });
 if (save.daily && save.daily.date === dateStr) return fail('done',{ daily });
 if (spIdx !== daily.sp || spotIdx !== daily.spot || phaseIdx !== daily.phase)
  return fail('miss',{ daily });
 save.daily.date = dateStr; // keep the pin: chip keeps naming the caught fish
 addCoins(save,daily.bonus);
 if (!save.stats) save.stats = {};
 save.stats.daily = (save.stats.daily || 0) + 1;
 return { ok: true,bonus: daily.bonus,daily };
}
export const orderAt = (n) => ORDERS[(((n |= 0) % 24) + 24) % 24];
export function buyGear(save,gearId) {
 const g = GEAR.find(x => x.id === gearId);
 if (!g) return fail('unknown');
 if (save.owned.includes(g.id)) { save.equipped[g.kind] = g.id; return { ok: true,reason: 'equipped',gear: g }; }
 if (!(save.coins >= g.price)) return fail('coins',{ gear: g });
 save.coins -= g.price; save.owned.push(g.id); save.equipped[g.kind] = g.id;
 return { ok: true,reason: 'bought',gear: g };
}
export function equipGear(save,gearId) {
 const g = GEAR.find(x => x.id === gearId);
 if (!g || !save.owned.includes(g.id)) return fail('unowned');
 save.equipped[g.kind] = g.id; return { ok: true,reason: 'equipped',gear: g };
}
export function sellLedger(save) {
 const total = save.ledger.reduce((a,c) => a + (c.value > 0 ? c.value : 0),0);
 if (!save.ledger.length || total <= 0) return fail('empty',{ total: 0 });
 addCoins(save,total); save.ledger = [];
 return { ok: true,reason: 'sold',total };
}
export function unlockSpot(save,i) {
 const spot = SPOTS[i];
 if (!spot) return fail('unknown');
 if (save.unlocked[i]) return { ok: true,reason: 'open',spot };
 if (!(save.coins >= spot.unlock)) return fail('coins',{ spot });
 save.coins -= spot.unlock; save.unlocked[i] = true;
 return { ok: true,reason: 'unlocked',spot };
}
export const canOpenPanel = (mode) => mode !== 'duel' && mode !== 'bite' && mode !== 'cast';
// Open panel is modal: no spot switch/buy from behind it.
export const modalAllows = (panel, action) =>
 !panel || /^(tab:|buy:|equip:|close-panel$|sell-all$|mute$)/.test(action);
// Free-swim gait per temperament (mean near 1; approach untouched).
export function swimGait(behavior, t, phase = 0) {
 const s = Math.sin(t * (behavior === 'bold' ? 3.1 : behavior === 'curious' ? 2.2 : behavior === 'shy' ? 1.4 : 0.9) + phase);
 return behavior === 'shy' ? (s > 0.55 ? 1.9 : 0.45)
  : behavior === 'bold' ? 1.15 + 0.25 * s
  : behavior === 'curious' ? 1 + 0.35 * s : 0.72 + 0.2 * s;
}
export const goldenExpired = (golden,mode) =>
 !!golden && golden.t <= 0 && mode !== 'duel' && mode !== 'bite' && mode !== 'caught';
export function nextFocus(idx,len,dir) {
 if (!len) return -1;
 if (!(idx >= 0 && idx < len)) return dir > 0 ? 0 : len - 1;
 return (idx + dir + len) % len;
}
export function queueToast(q,item) {
 if (q.some(x => x.text === item.text)) return q;
 item.age = 0;
 if (q.length >= 6) { // full: evict oldest plain toast, else oldest unlock
  const stale = q.findIndex(x => !x.medal);
  if (stale >= 0) q.splice(stale,1);
  else if (item.medal) { // 6 unlocks queued: fold extras into last, count kept
   const last = q[q.length - 1]; last.more = (last.more || 0) + 1;
   last.text = last.text.replace(/ \+\d+ more unlocks? \(see Medals\/Tales\)$/,'')
    + ` +${last.more} more unlock${last.more > 1 ? 's' : ''} (see Medals/Tales)`;
   return q;
  } else return q;
 }
 if (item.medal) q.splice(q.filter(x => x.medal).length,0,item); // unlocks first, FIFO
 else q.push(item);
 return q;
}
// toasts hold while panel/pause/catch card owns the screen: never expire unseen
export const toastHeld = (mode,panel,paused) => !!paused || !!panel || mode === 'caught';
export function nextGearFocus(id,owned,equipped) { // where focus lands when buy/equip removes its button
 const i = GEAR.findIndex(g => g.id === id);
 for (let k = 1; k <= GEAR.length; k++) { const g = GEAR[(i + k) % GEAR.length];
  if (equipped[g.kind] !== g.id) return `${owned.includes(g.id) ? 'equip' : 'buy'}:${g.id}`; }
 return 'tab:shop';
}
export function ageToasts(q,dt) {
 dt = max(0,dt || 0);
 for (const x of q) x.age = (x.age || 0) + dt;
 return q.filter(x => x.medal || x.age <= 14);
}
