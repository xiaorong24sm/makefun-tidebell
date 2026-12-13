// Save shape + localStorage persistence. Pure (de)serialization so tests can round-trip it.
// deserialize() hardens every field: a corrupt or hand-edited save can never put
// the game into an out-of-range spot/phase or resurrect phantom fish and gear.
import { GEAR, SPECIES } from './data.js';
import { gradeOf } from './sim.js';

export const SAVE_KEY = 'tidebell-save-v1';

export function freshSave() {
  return {
    coins: 40, spot: 0, phase: 0, casts: 0,
    unlocked: [true, false, false, false, false, false, false, false],
    owned: ['rod1', 'bel1', 'bai1'],
    equipped: { rod: 'rod1', bell: 'bel1', bait: 'bai1' },
    journal: {},            // species index -> { count, bestKg, trophy }
    ledger: [],             // unsold catch: { sp, kg, value, grade }
    orderCursor: 0,         // next order to deal
    orders: [],             // active: { sp, count, bonus, got }
    totalCaught: 0, bestGolden: 0, muted: false, volume: 0.8,
  };
}

export function serialize(save) { return JSON.stringify(save); }

const intIn = (v, lo, hi, dflt) => {
  const n = Math.floor(+v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
};
const fin = (v, dflt) => (Number.isFinite(+v) ? +v : dflt);
const spOk = (v) => Number.isInteger(+v) && +v >= 0 && +v < SPECIES.length;

export function deserialize(text) {
  const base = freshSave();
  if (!text) return base;
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    const out = { ...base };
    out.coins = raw.coins == null ? base.coins : intIn(raw.coins, 0, 1e9, base.coins);
    out.spot = intIn(raw.spot, 0, 7, 0);
    out.phase = intIn(raw.phase, 0, 3, 0);
    out.casts = intIn(raw.casts, 0, 1e9, 0);
    out.totalCaught = intIn(raw.totalCaught, 0, 1e9, 0);
    out.bestGolden = intIn(raw.bestGolden, 0, 1e9, 0);
    out.orderCursor = intIn(raw.orderCursor, 0, 1e9, 0);
    out.muted = !!raw.muted;
    out.volume = Math.max(0, Math.min(1, fin(raw.volume, 0.8)));
    out.unlocked = Array.isArray(raw.unlocked)
      ? [true, ...[1, 2, 3, 4, 5, 6, 7].map(i => !!raw.unlocked[i])] : base.unlocked; // old 6-spot saves: new spots start locked
    if (!out.unlocked[out.spot]) out.spot = 0;   // never wake up in locked water
    const known = new Set(GEAR.map(g => g.id));
    out.owned = Array.isArray(raw.owned) ? [...new Set(raw.owned.filter(id => known.has(id)))] : [];
    for (const id of base.owned) if (!out.owned.includes(id)) out.owned.push(id);
    out.equipped = { ...base.equipped };
    for (const kind of ['rod', 'bell', 'bait']) {
      const id = raw.equipped && raw.equipped[kind];
      const g = GEAR.find(x => x.id === id && x.kind === kind);
      if (g && out.owned.includes(id)) out.equipped[kind] = id;
    }
    out.journal = {};
    if (raw.journal && typeof raw.journal === 'object' && !Array.isArray(raw.journal)) {
      for (const [k, v] of Object.entries(raw.journal)) {
        if (!spOk(k) || !v || typeof v !== 'object') continue;
        const sp = +k;
        const bestKg = Math.max(0, fin(v.bestKg, 0));
        // old saves have no trophy flag: derive it from the best weight.
        out.journal[sp] = { count: intIn(v.count, 1, 1e6, 1), bestKg,
          trophy: !!v.trophy || (bestKg > 0 && gradeOf(SPECIES[sp], bestKg).id === 'TROPHY') };
      }
    }
    out.ledger = Array.isArray(raw.ledger) ? raw.ledger
      .filter(c => c && spOk(c.sp) && fin(c.kg, 0) > 0 && fin(c.value, 0) > 0)
      .map(c => { const sp = intIn(c.sp, 0, SPECIES.length - 1, 0), kg = +(+c.kg).toFixed(2);
        // old saves have no grade: recompute it from species + weight.
        const grade = ['S', 'M', 'L', 'TROPHY'].includes(c.grade) ? c.grade : gradeOf(SPECIES[sp], kg).id;
        return { sp, kg, value: intIn(c.value, 1, 1e7, 1), grade }; })
      .slice(-60) : [];
    out.orders = Array.isArray(raw.orders) ? raw.orders
      .filter(o => o && spOk(o.sp) && intIn(o.count, 0, 99, 0) > 0)
      .map(o => ({
        sp: intIn(o.sp, 0, SPECIES.length - 1, 0), count: intIn(o.count, 1, 99, 1),
        bonus: intIn(o.bonus, 0, 1e6, 0),
        got: Math.min(intIn(o.count, 1, 99, 1) - 1, intIn(o.got, 0, 99, 0)),
      })).slice(0, 3) : [];
    return out;
  } catch { return base; }
}

export function loadSave(storage) {
  try { return deserialize(storage ? storage.getItem(SAVE_KEY) : null); }
  catch { return freshSave(); }
}

export function storeSave(storage, save) {
  try { if (storage) storage.setItem(SAVE_KEY, serialize(save)); } catch { /* private mode: play on */ }
}
