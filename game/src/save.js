import { GEAR,SPECIES,MEDALS,TALES } from './data.js';
import { gradeOf } from './sim.js';
export const SAVE_KEY = 'tidebell-save-v1';
const { max,min } = Math;
export function freshSave() {
 return {
  coins: 40,spot: 0,phase: 0,casts: 0,
  unlocked: [true,false,false,false,false,false,false,false],
  owned: ['rod1','bel1','bai1'],
  equipped: { rod: 'rod1',bell: 'bel1',bait: 'bai1' },
  journal: {},
  ledger: [],
  orderCursor: 0,
  orders: [],
  totalCaught: 0,bestGolden: 0,muted: false,volume: 0.8,
  medals: [],tales: [],
  daily: { date: '' },
  stats: { legendary: 0,trophy: 0,shy: 0,bold: 0,rare: 0,night: 0,strong: 0,
   orders: 0,sold: 0,perfect: 0,feint: 0,combo: 1,goldenFish: 0,daily: 0,
   visited: [0],phases: [] },
 };
}
export function serialize(save) { return JSON.stringify(save); }
const intIn = (v,lo,hi,dflt) => {
 const n = typeof v === 'number' ? Math.floor(v) : NaN;
 return Number.isFinite(n) ? max(lo,min(hi,n)) : dflt;
};
const fin = (v,dflt) => (typeof v === 'number' && Number.isFinite(v) ? v : dflt);
const spOk = (v) => Number.isInteger(v) && v >= 0 && v < SPECIES.length;
export function deserialize(text) {
 const base = freshSave();
 if (!text) return base;
 try {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const out = { ...base };
  out.coins = raw.coins == null ? base.coins : intIn(raw.coins,0,1e9,base.coins);
  out.spot = intIn(raw.spot,0,7,0);
  out.phase = intIn(raw.phase,0,3,0);
  out.casts = intIn(raw.casts,0,1e9,0);
  out.totalCaught = intIn(raw.totalCaught,0,1e9,0);
  out.bestGolden = intIn(raw.bestGolden,0,1e9,0);
  out.orderCursor = intIn(raw.orderCursor,0,1e9,0);
  out.muted = raw.muted === true;
  out.volume = max(0,min(1,fin(raw.volume,0.8)));
  out.unlocked = Array.isArray(raw.unlocked)
   ? [true,...[1,2,3,4,5,6,7].map(i => raw.unlocked[i] === true)] : base.unlocked;
  if (!out.unlocked[out.spot]) out.spot = 0;
  const known = new Set(GEAR.map(g => g.id));
  out.owned = Array.isArray(raw.owned) ? [...new Set(raw.owned.filter(id => known.has(id)))] : [];
  for (const id of base.owned) if (!out.owned.includes(id)) out.owned.push(id);
  out.equipped = { ...base.equipped };
  for (const kind of ['rod','bell','bait']) {
   const id = raw.equipped && raw.equipped[kind];
   const g = GEAR.find(x => x.id === id && x.kind === kind);
   if (g && out.owned.includes(id)) out.equipped[kind] = id;
  }
  out.journal = {};
  if (raw.journal && typeof raw.journal === 'object' && !Array.isArray(raw.journal)) {
   for (const [k,v] of Object.entries(raw.journal)) {
    if (!spOk(+k) || !v || typeof v !== 'object') continue;
    const sp = +k,count = intIn(v.count,0,1e6,0);
    const bestKg = min(SPECIES[sp].kg[1],max(SPECIES[sp].kg[0],fin(v.bestKg,0)));
    if (count && bestKg) { const prev = out.journal[sp] || { count: 0,bestKg: 0 };
     const kg = max(prev.bestKg,bestKg);
     out.journal[sp] = { count: max(prev.count,count),bestKg: kg,
      trophy: gradeOf(SPECIES[sp],kg).id === 'TROPHY' }; }
   }
  }
  out.ledger = Array.isArray(raw.ledger) ? raw.ledger
   .filter(c => c && spOk(c.sp) && fin(c.kg,0) > 0 && fin(c.value,0) > 0)
   .map(c => { const sp = c.sp,kg = min(SPECIES[sp].kg[1],max(SPECIES[sp].kg[0],+c.kg.toFixed(2)));
    return { sp,kg,value: intIn(c.value,1,2000,1),grade: gradeOf(SPECIES[sp],kg).id }; })
   .slice(-60) : [];
  const knownIds = (list,items) => { const ids = new Set(items.map(i => i.id));
   return Array.isArray(list) ? [...new Set(list.filter(id => ids.has(id)))] : []; };
  out.medals = knownIds(raw.medals,MEDALS);
  out.tales = knownIds(raw.tales,TALES);
  const dd = raw.daily && raw.daily.date;
  out.daily = { date: typeof dd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dd) && new Date(dd + 'T12:00:00').getDate() === +dd.slice(8) ? dd : '' };
  const pin = raw.daily && raw.daily.pin;
  if (typeof pin === 'string' && /^\d{4}-\d{2}-\d{2}:\d{1,2}:[0-3]$/.test(pin)) out.daily.pin = pin;
  {
   const rs = raw.stats && typeof raw.stats === 'object' && !Array.isArray(raw.stats) ? raw.stats : null;
   const st = { ...base.stats };
   for (const k of ['legendary','trophy','shy','bold','rare','night','strong','orders',
    'sold','perfect','feint','goldenFish','daily']) st[k] = intIn(rs && rs[k],0,1e9,0);
   st.combo = intIn(rs && rs.combo,1,8,1);
   const uniqIn = (arr,hi) => [...new Set((Array.isArray(arr) ? arr : [])
    .map(v => (Number.isInteger(v) ? v : -1)).filter(v => v >= 0 && v <= hi))];
   st.visited = uniqIn(rs && rs.visited,7).filter(i => out.unlocked[i]);
   out.unlocked.forEach((u,i) => { if (u && !st.visited.includes(i)) st.visited.push(i); }); // unlock happens by visiting
   if (!st.visited.includes(out.spot)) st.visited.push(out.spot);
   st.phases = uniqIn(rs && rs.phases,3);
   if (!rs) for (const [k,v] of Object.entries(out.journal)) {
    const sp = SPECIES[+k];
    if (sp.behavior === 'shy') st.shy += v.count;
    if (sp.behavior === 'bold') st.bold += v.count;
    if (sp.rarity === 'rare') st.rare += v.count;
    if (sp.rarity === 'legendary') st.legendary += v.count;
   }
   out.stats = st;
  }
  const orderSeen = new Set();
  out.orders = Array.isArray(raw.orders) ? raw.orders
   .filter(o => o && spOk(o.sp) && intIn(o.count,0,99,0) > 0 && intIn(o.bonus,0,1000,0) > 0
    && !orderSeen.has(o.sp) && orderSeen.add(o.sp))
   .map(o => ({
    sp: o.sp,count: intIn(o.count,1,99,1),
    bonus: intIn(o.bonus,0,1000,0),
    got: min(intIn(o.count,1,99,1) - 1,intIn(o.got,0,99,0)),
   })).slice(0,3) : [];
  return out;
 } catch { return base; }
}
export function loadSave(storage) {
 try { return deserialize(storage ? storage.getItem(SAVE_KEY) : null); }
 catch { return freshSave(); }
}
export function storeSave(storage,save) {
 try { if (storage) storage.setItem(SAVE_KEY,serialize(save)); } catch { /* private mode: play on */ }
}
