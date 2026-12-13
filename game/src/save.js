// Save shape + localStorage persistence. Pure (de)serialization so tests can round-trip it.
export const SAVE_KEY = 'tidebell-save-v1';

export function freshSave() {
  return {
    coins: 40, spot: 0, phase: 0, casts: 0,
    unlocked: [true, false, false, false, false, false],
    owned: ['rod1', 'bel1', 'bai1'],
    equipped: { rod: 'rod1', bell: 'bel1', bait: 'bai1' },
    journal: {},            // species index -> { count, bestKg }
    ledger: [],             // unsold catch: { sp, kg, value }
    orderCursor: 0,         // next order to deal
    orders: [],             // active: { sp, count, bonus, got }
    totalCaught: 0, bestGolden: 0, muted: false, volume: 0.8,
  };
}

export function serialize(save) { return JSON.stringify(save); }

export function deserialize(text) {
  const base = freshSave();
  if (!text) return base;
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object') return base;
    const out = { ...base, ...raw };
    out.equipped = { ...base.equipped, ...(raw.equipped || {}) };
    if (!Array.isArray(out.unlocked) || out.unlocked.length !== 6) out.unlocked = base.unlocked;
    if (!Array.isArray(out.owned)) out.owned = base.owned;
    if (!Array.isArray(out.ledger)) out.ledger = [];
    if (!Array.isArray(out.orders)) out.orders = [];
    if (!out.journal || typeof out.journal !== 'object') out.journal = {};
    out.coins = Math.max(0, Math.floor(+out.coins || 0));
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
