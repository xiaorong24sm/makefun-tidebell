// TIDEBELL content data: 8 spots, 48 species, 12 gear, 24 orders, 24 medals, 4 phases,
// 8 spot currents, 4 size grades (sim.js).
// Every number the title and README quote comes from these tables.

export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  icon: 'sunrise', sky: ['#2b3a67', '#e8907c', '#ffd9a0'], sun: '#ffb37c', sunY: 0.82, tint: 'rgba(255,150,90,0.10)', music: 0 },
  { id: 'noon',  name: 'Noon',  icon: 'sun',     sky: ['#3d7dc4', '#7ec3e8', '#d8f2f7'], sun: '#fff3b0', sunY: 0.18, tint: 'rgba(120,200,255,0.05)', music: 1 },
  { id: 'dusk',  name: 'Dusk',  icon: 'sunset',  sky: ['#33254f', '#b5526e', '#ff9e64'], sun: '#ff8c5a', sunY: 0.88, tint: 'rgba(255,110,80,0.12)', music: 2 },
  { id: 'night', name: 'Night', icon: 'moon',    sky: ['#060b24', '#12224d', '#1d3a5f'], sun: '#e8ecff', sunY: 0.22, tint: 'rgba(20,40,110,0.16)', music: 3 },
];

// scenery: reed | lantern | kelp | chapel | ice | trench | ember | moonbay
export const SPOTS = [
  { id: 'reed',    name: 'Reed Shallows',   short: 'Reeds',   scenery: 'reed',    unlock: 0,    cur: [1, 0.25], water: ['#2e8f86', '#166b6e', '#0a3f4d'], bed: '#274d3d', far: '#1d5c52', near: '#123c36' },
  { id: 'lantern', name: 'Lantern Pier',    short: 'Pier',    scenery: 'lantern', unlock: 150,  cur: [1, 0.72], water: ['#3a7ca8', '#1f567e', '#0d3355'], bed: '#3d3428', far: '#274b66', near: '#16324a' },
  { id: 'kelp',    name: 'Kelp Cathedral',  short: 'Kelp',    scenery: 'kelp',    unlock: 300,  cur: [-1, 0.45], water: ['#2f9e7a', '#15705c', '#073f3c'], bed: '#1e4034', far: '#14594a', near: '#0a3830' },
  { id: 'chapel',  name: 'Sunken Chapel',   short: 'Chapel',  scenery: 'chapel',  unlock: 500,  cur: [1, 0.35], water: ['#4a6fa5', '#2b4a78', '#12294d'], bed: '#2c2c38', far: '#31456b', near: '#1a2a47' },
  { id: 'ice',     name: 'Ice Shelf',       short: 'Ice',     scenery: 'ice',     unlock: 800, cur: [-1, 0.60], water: ['#6fc3d8', '#3d8fb4', '#17597e'], bed: '#9fc6d4', far: '#7fb2c9', near: '#4d84a3' },
  { id: 'trench',  name: 'Midnight Trench', short: 'Trench',  scenery: 'trench',  unlock: 1150, cur: [1, 0.85], water: ['#1d3a6e', '#10234d', '#050d26'], bed: '#10182e', far: '#16264a', near: '#0a142e' },
  { id: 'ember',   name: 'Ember Falls',     short: 'Ember',   scenery: 'ember',   unlock: 1500, cur: [-1, 0.78], water: ['#8a5a44', '#5c3a34', '#2c1e26'], bed: '#241a1c', far: '#4a2e2a', near: '#2e1c1e' },
  { id: 'moonbay', name: 'Paper Moon Bay',  short: 'Moon Bay', scenery: 'moonbay', unlock: 1950, cur: [1, 0.18], water: ['#7a9ab8', '#4a6a94', '#243a5c'], bed: '#9aa4b4', far: '#5a6e8c', near: '#36465e' },
];

export const RARITY = {
  common:    { name: 'Common',    stars: 1, base: 12,  weight: 46 },
  fine:      { name: 'Fine',      stars: 2, base: 38,  weight: 26 },
  rare:      { name: 'Rare',      stars: 3, base: 115, weight: 12 },
  legendary: { name: 'Legendary', stars: 4, base: 500, weight: 1.5 },
};

// behavior: curious (turns to the bell) | shy (darts away) | bold (charges) | lazy (slow drift, needs close ring)
// shape: slim | round | long | flat | bulky | finned.  pattern: plain | stripes | spots | bands | glow
// depth: 0 shallow, 1 mid, 2 deep.  phases: which day phases it is active in (indices into PHASES).
// size: body length in px at reference scale.  kg: [min,max] weight.  fight: surge strength 0..1.
const S = (name, spot, rarity, behavior, shape, pattern, depth, phases, size, kg, fight, body, fin, mark) =>
  ({ name, spot, rarity, behavior, shape, pattern, depth, phases, size, kg, fight, body, fin, mark });

export const SPECIES = [
  // Reed Shallows
  S('Reed Perch',        0, 'common',    'curious', 'slim',   'stripes', 0, [0,1,2],   54, [0.2,0.9],  0.25, '#7fae4c', '#4c7a2e', '#2e521c'),
  S('Sun Minnow',        0, 'common',    'shy',     'slim',   'plain',   0, [0,1],     38, [0.05,0.3], 0.12, '#e8c84a', '#c49a26', '#fff2b0'),
  S('Pond Dace',         0, 'common',    'curious',    'round',  'spots',   0, [0,1,2],     48, [0.2,0.7],  0.18, '#9db8a4', '#5f7f6a', '#3c5a48'),
  S('Lily Carp',         0, 'fine',      'curious', 'round',  'spots',   1, [0,2],     72, [0.8,2.4],  0.38, '#e08a5a', '#b45a34', '#7c3a1e'),
  S('Amber Tench',       0, 'rare',      'lazy',     'bulky',  'plain',   2, [2,3],     84, [1.2,3.6],  0.64, '#c98a2e', '#8f5c16', '#5e3c0c'),
  S('Golden Reed King',  0, 'legendary', 'bold',    'finned', 'glow',    1, [0],       118,[3.0,7.5],  0.85, '#f2b63c', '#d97f1e', '#fff0a8'),
  // Lantern Pier
  S('Lantern Smelt',     1, 'common',    'curious', 'slim',   'glow',    0, [2,3],     42, [0.1,0.4],  0.15, '#f0a04a', '#c46a1e', '#ffe9b0'),
  S('Dock Bream',        1, 'common',    'lazy',    'flat',   'plain',   1, [0,1,2],   58, [0.4,1.2],  0.24, '#8aa4b8', '#56708a', '#33485c'),
  S('Paperfin',          1, 'common',    'shy',     'finned', 'bands',   0, [1,2],     46, [0.1,0.5],  0.16, '#e8dcc0', '#c4a878', '#8a6c3c'),
  S('Cinder Koi',        1, 'fine',      'curious', 'round',  'spots',   1, [0,2,3],   76, [0.9,2.8],  0.42, '#d84a3a', '#f0e0cc', '#5c1a12'),
  S('Harbor Pike',       1, 'rare',      'bold',    'long',   'stripes', 1, [0,1],     96, [1.5,4.5],  0.78, '#5a7a4a', '#37502a', '#cfe0a8'),
  S('Festival Dragonfish',1,'legendary', 'bold',    'long',   'glow',    2, [3],       132,[4.0,9.0],  0.92, '#c43a5e', '#f2a03c', '#ffe9a8'),
  // Kelp Cathedral
  S('Kelp Wrasse',       2, 'common',    'curious', 'slim',   'stripes', 1, [0,1],     52, [0.3,0.9],  0.26, '#3fae7a', '#1e7a52', '#b8f0d0'),
  S('Choirfish',         2, 'common',    'curious', 'round',  'bands',   0, [0,1,2],   44, [0.2,0.6],  0.18, '#e8e4f0', '#7a6ab0', '#463a78'),
  S('Glass Tetra',       2, 'common',    'shy',     'slim',   'plain',   0, [1],       34, [0.03,0.2], 0.10, '#bfe8f2', '#6ab8cc', '#ffffff'),
  S('Kelp Eel',          2, 'fine',      'lazy',    'long',   'stripes', 2, [2,3],     104,[0.7,2.2],  0.48, '#4a7a3a', '#2c5222', '#a8cc7a'),
  S('Abbot Grouper',     2, 'rare',      'bold',    'bulky',  'spots',   2, [1,2],     100,[2.0,5.5],  0.82, '#7a5a8a', '#4c3460', '#d8c4ec'),
  S('Verdant Saint',     2, 'legendary', 'curious', 'finned', 'glow',    1, [0,1],     124,[3.5,8.0],  0.88, '#2ec48a', '#f2e29a', '#eaffd8'),
  // Sunken Chapel
  S('Bell Goby',         3, 'common',    'curious', 'round',  'spots',   2, [0,1,2,3], 40, [0.1,0.4],  0.16, '#c4a86a', '#8a6c34', '#54401a'),
  S('Candlefish',        3, 'common',    'shy',     'slim',   'glow',    1, [3],       48, [0.2,0.6],  0.18, '#f2d89a', '#d8a84a', '#fff6d8'),
  S('Vesper Trout',      3, 'common',    'curious', 'slim',   'spots',   0, [2,3],     60, [0.4,1.3],  0.34, '#6a8ab0', '#3c5a80', '#e8a0b8'),
  S('Crypt Catfish',     3, 'fine',      'lazy',    'bulky',  'plain',   2, [3],       92, [1.4,4.0],  0.55, '#5a5a72', '#34344a', '#a8a8c4'),
  S('Relic Sturgeon',    3, 'rare',      'shy',     'long',   'bands',   2, [0,3],     116,[2.5,6.5],  0.86, '#8a8a96', '#565662', '#d8d8e2'),
  S('Old Bellkeeper',    3, 'legendary', 'bold',    'bulky',  'glow',    2, [3],       140,[5.0,11.0], 0.95, '#b08a3c', '#6a4c1a', '#ffeeb0'),
  // Ice Shelf
  S('Frost Smelt',       4, 'common',    'shy',     'slim',   'plain',   0, [0,1],     40, [0.1,0.4],  0.15, '#cfe8f2', '#8ab8cc', '#ffffff'),
  S('Glacier Cod',       4, 'common',    'lazy',    'bulky',  'spots',   2, [0,1,2],   70, [0.8,2.4],  0.40, '#7a9ab0', '#4a6a84', '#dceef6'),
  S('Snowflake Char',    4, 'common',    'curious', 'slim',   'spots',   1, [0,2],     56, [0.3,1.0],  0.30, '#a8c8dc', '#5a84a8', '#ffffff'),
  S('Aurora Salmon',     4, 'fine',      'bold',    'slim',   'bands',   0, [2,3],     82, [1.0,3.2],  0.60, '#5ac48a', '#c45a8a', '#b8ffe0'),
  S('Ice Pike',          4, 'rare',      'bold',    'long',   'stripes', 1, [1,2],     104,[1.8,5.0],  0.88, '#9ad4e8', '#4a90b4', '#eafcff'),
  S('Winter Crown',      4, 'legendary', 'shy',     'finned', 'glow',    1, [3],       126,[3.5,8.5],  0.90, '#e8f4ff', '#7ab8e8', '#a8e8ff'),
  // Midnight Trench
  S('Lantern Angler',    5, 'common',    'bold',    'bulky',  'glow',    2, [3],       66, [0.6,1.8],  0.50, '#4a3a6e', '#2c2148', '#ffe98a'),
  S('Void Eel',          5, 'common',    'shy',     'long',   'plain',   2, [2,3],     108,[0.5,1.6],  0.44, '#2c2c4a', '#16162c', '#6a6ab0'),
  S('Starfall Ray',      5, 'common',    'lazy',    'flat',   'spots',   1, [3],       88, [1.0,3.0],  0.42, '#3a4a8a', '#222e5c', '#ffeeb0'),
  S('Gloom Shark',       5, 'fine',      'bold',    'slim',   'plain',   1, [2,3],     118,[2.5,6.0],  0.78, '#5a6a7e', '#38454f', '#cfe0ea'),
  S('Comet Oarfish',     5, 'rare',      'curious', 'long',   'bands',   1, [3],       148,[2.0,5.5],  0.84, '#c46a8a', '#8a3a5c', '#ffd8e8'),
  S('The Midnight Bell', 5, 'legendary', 'curious', 'finned', 'glow',    2, [3],       152,[6.0,14.0], 1.00, '#2a3a8a', '#f2c44a', '#fff3b0'),
  // Ember Falls (volcanic warm springs: steam, obsidian, plunge current)
  S('Ash Minnow',        6, 'common',    'curious', 'slim',   'plain',   0, [0,1,2],   40, [0.05,0.35],0.14, '#9a8f88', '#5c4a42', '#ffb37c'),
  S('Ember Tetra',       6, 'common',    'shy',     'slim',   'glow',    0, [2,3],     36, [0.03,0.25],0.12, '#e86a3a', '#a83a1e', '#ffd97a'),
  S('Basalt Goby',       6, 'common',    'lazy',    'bulky',  'spots',   2, [0,1,2,3], 54, [0.2,0.8],  0.28, '#4a4448', '#2c282c', '#c46a4a'),
  S('Steam Koi',         6, 'fine',      'curious', 'round',  'bands',   1, [0,2],     78, [0.9,2.9],  0.45, '#e8ded2', '#c46a4a', '#7c3a22'),
  S('Obsidian Pike',     6, 'rare',      'bold',    'long',   'stripes', 1, [1,2],     104,[1.8,5.2],  0.80, '#2e2a30', '#161318', '#ff9a5a'),
  S('Emberfall Dragon',  6, 'legendary', 'bold',    'long',   'glow',    1, [2],       138,[5.0,12.0], 0.94, '#c43a1e', '#f28c3c', '#ffe9a8'),
  // Paper Moon Bay (pale moonlit shallows: paper boats, silver fish)
  S('Paper Minnow',      7, 'common',    'shy',     'slim',   'plain',   0, [2,3],     38, [0.04,0.3], 0.12, '#f0ece2', '#c8c0ae', '#8a94a8'),
  S('Silver Dace',       7, 'common',    'curious', 'slim',   'stripes', 0, [0,1,2],   50, [0.2,0.8],  0.22, '#c8d4e2', '#7a94b0', '#ffffff'),
  S('Pale Mullet',       7, 'common',    'lazy',    'round',  'plain',   1, [1,2,3],   62, [0.4,1.4],  0.26, '#b8c4cc', '#7c8c96', '#eef4f8'),
  S('Origami Koi',       7, 'fine',      'curious', 'finned', 'bands',   1, [2,3],     80, [0.9,3.0],  0.44, '#f4ead8', '#d88a6a', '#5a6e8c'),
  S('Silver Crescent',   7, 'rare',      'shy',     'long',   'glow',    2, [3],       112,[1.6,4.8],  0.78, '#d8e4f2', '#8aa8cc', '#fff6d8'),
  S('Paper Moon Queen',  7, 'legendary', 'curious', 'finned', 'glow',    1, [3],       134,[4.5,10.5], 0.91, '#eef0f8', '#b8c4e8', '#ffd97a'),
];

// kind: rod (reel power + line strength), bell (ring radius + reveal time), bait (attraction + rare luck)
export const GEAR = [
  { id: 'rod1', kind: 'rod',  name: 'Willow Rod',    price: 0,    power: 1.00, desc: 'A bendy starter rod.' },
  { id: 'rod2', kind: 'rod',  name: 'Bamboo Rod',    price: 120,  power: 1.25, desc: 'Reels faster, steadier line.' },
  { id: 'rod3', kind: 'rod',  name: 'Carbon Rod',    price: 450,  power: 1.55, desc: 'Reels much faster, calmer tension.' },
  { id: 'rod4', kind: 'rod',  name: 'Tidecaller Rod',price: 1200, power: 1.90, desc: 'The surge barely moves your line.' },
  { id: 'bel1', kind: 'bell', name: 'Tin Bell',      price: 0,    power: 1.00, desc: 'A soft ring, short reveal.' },
  { id: 'bel2', kind: 'bell', name: 'Brass Bell',    price: 100,  power: 1.35, desc: 'Ring +35%. Heavier: resists current.' },
  { id: 'bel3', kind: 'bell', name: 'Silver Chime',  price: 400,  power: 1.70, desc: 'Ring +70%, long reveal, holds in current.' },
  { id: 'bel4', kind: 'bell', name: 'Deep Bell',     price: 1100, power: 2.10, desc: 'Huge ring. Barely drifts in a riptide.' },
  { id: 'bai1', kind: 'bait', name: 'Bread Crumb',   price: 0,    power: 1.00, desc: 'Plain, honest bait.' },
  { id: 'bai2', kind: 'bait', name: 'Glow Worm',     price: 80,   power: 1.40, desc: 'Fish notice you sooner, hold against drift.' },
  { id: 'bai3', kind: 'bait', name: 'Spice Shrimp',  price: 350,  power: 1.80, desc: 'Bold fish charge in.' },
  { id: 'bai4', kind: 'bait', name: 'Moon Moth',     price: 900,  power: 2.30, desc: 'Rare fish rise.' },
];

// 24 rotating orders: catch `count` of species index `sp` for `bonus` coins on top of sale value.
export const ORDERS = [
  { sp: 0,  count: 3, bonus: 60 },  { sp: 3,  count: 2, bonus: 120 }, { sp: 36, count: 3, bonus: 90 },
  { sp: 6,  count: 3, bonus: 70 },  { sp: 9,  count: 2, bonus: 140 }, { sp: 42, count: 4, bonus: 80 },
  { sp: 12, count: 3, bonus: 80 },  { sp: 15, count: 2, bonus: 150 }, { sp: 39, count: 2, bonus: 170 },
  { sp: 18, count: 4, bonus: 90 },  { sp: 20, count: 2, bonus: 130 }, { sp: 45, count: 2, bonus: 180 },
  { sp: 24, count: 3, bonus: 100 }, { sp: 27, count: 2, bonus: 180 }, { sp: 40, count: 1, bonus: 320 },
  { sp: 30, count: 2, bonus: 160 }, { sp: 32, count: 2, bonus: 200 }, { sp: 46, count: 1, bonus: 340 },
  { sp: 1,  count: 4, bonus: 55 },  { sp: 10, count: 1, bonus: 220 }, { sp: 16, count: 1, bonus: 240 },
  { sp: 22, count: 1, bonus: 260 }, { sp: 28, count: 1, bonus: 300 }, { sp: 34, count: 1, bonus: 340 },
];

// Silhouette form per species name: the renderer draws a distinct body plan for
// each, so a ray reads as a ray and a dragonfish carries whiskers and a crest.
export const FORM = {
  'Festival Dragonfish': 'dragon', 'Golden Reed King': 'dragon',
  'Starfall Ray': 'ray', 'Dock Bream': 'ray',
  'Lantern Angler': 'angler', 'Crypt Catfish': 'catfish',
  'Kelp Eel': 'eel', 'Void Eel': 'eel', 'Comet Oarfish': 'eel',
  'Harbor Pike': 'pike', 'Ice Pike': 'pike', 'Gloom Shark': 'shark',
  'Relic Sturgeon': 'sturgeon', 'The Midnight Bell': 'bell',
  'Old Bellkeeper': 'bell', 'Bell Goby': 'bell',
  'Verdant Saint': 'saint', 'Winter Crown': 'crown',
  'Emberfall Dragon': 'dragon', 'Obsidian Pike': 'pike',
  'Silver Crescent': 'eel', 'Paper Moon Queen': 'crescent',
  // every remaining species named explicitly: no journal silhouette ever
  // falls back to a generic oval (asserted for all 48 in tests).
  'Reed Perch': 'slim', 'Sun Minnow': 'slim', 'Pond Dace': 'round',
  'Lily Carp': 'round', 'Amber Tench': 'bulky', 'Lantern Smelt': 'slim',
  'Paperfin': 'finned', 'Cinder Koi': 'round', 'Kelp Wrasse': 'slim',
  'Choirfish': 'round', 'Glass Tetra': 'slim', 'Abbot Grouper': 'bulky',
  'Candlefish': 'slim', 'Vesper Trout': 'slim', 'Frost Smelt': 'slim',
  'Glacier Cod': 'bulky', 'Snowflake Char': 'slim', 'Aurora Salmon': 'slim',
  'Ash Minnow': 'slim', 'Ember Tetra': 'slim', 'Basalt Goby': 'bulky',
  'Steam Koi': 'round', 'Paper Minnow': 'slim', 'Silver Dace': 'slim',
  'Pale Mullet': 'round', 'Origami Koi': 'finned',
};
export const formOf = (sp) => FORM[sp.name] || sp.shape;

// 24 medals: long-tail goals, each a real tracked counter (sim.js medalValue).
// stat names the counter, target the honest threshold; progress is capped
// for display and awarding is idempotent, so no medal can unlock twice.
const M = (id, name, desc, icon, stat, target) => ({ id, name, desc, icon, stat, target });
export const MEDALS = [
  M('first', 'First Catch', 'Land your first fish', 'fish', 'caught', 1),
  M('legendary', 'Legendary!', 'Catch a legendary fish', 'star', 'legendary', 1),
  M('trophy5', 'Trophy x5', 'Land 5 TROPHY grades', 'crown', 'trophy', 5),
  M('journal12', 'Journal 12', 'Stamp 12 species', 'book', 'journal', 12),
  M('journal24', 'Journal 24', 'Stamp 24 species', 'book', 'journal', 24),
  M('journal36', 'Journal 36', 'Stamp 36 species', 'book', 'journal', 36),
  M('journal48', 'Full Journal', 'Stamp all 48 species', 'book', 'journal', 48),
  M('combo5', 'Combo x5', 'Reach a x5 combo', 'bolt', 'combo', 5),
  M('golden1000', 'Golden 1000', 'Score 1000 in Golden Hour', 'clock', 'golden', 1000),
  M('shy10', 'Shy Whisperer', 'Catch 10 shy fish', 'eye', 'shy', 10),
  M('night20', 'Night Owl', 'Catch 20 fish at Night', 'moon', 'night', 20),
  M('strong10', 'Current Rider', '10 catches in strong current', 'bolt', 'strong', 10),
  M('orders10', 'Order Master', 'Complete 10 harbor orders', 'list', 'orders', 10),
  M('sold5000', 'Merchant', 'Sell 5000 coins of fish', 'coin', 'sold', 5000),
  M('perfect10', 'Perfect x10', 'Land 10 perfect hooks', 'check', 'perfect', 10),
  M('feint1', 'Feint Reader', 'Land a fish after a feint', 'eye', 'feint', 1),
  M('spots8', 'All Waters', 'Visit all 8 spots', 'sunrise', 'spots', 8),
  M('caught100', 'Century', 'Catch 100 fish in total', 'fish', 'caught', 100),
  M('rare15', 'Rare Hunter', 'Catch 15 rare fish', 'star', 'rare', 15),
  M('bold15', 'Bold Tamer', 'Catch 15 bold fish', 'bolt', 'bold', 15),
  M('phases4', 'Four Phases', 'Catch fish in all 4 phases', 'sun', 'phases', 4),
  M('gear12', 'Gear Collector', 'Own all 12 gear items', 'bag', 'gear', 12),
  M('goldenFish10', 'Golden Catcher', 'Catch 10 Golden Hour fish', 'clock', 'goldenFish', 10),
  M('daily5', 'Tide Devotee', 'Finish 5 Daily Tides', 'bell', 'daily', 5),
];

export const BEHAVIOR = {
  curious: { icon: 'heart', label: 'Curious: turns to the bell' },
  shy:     { icon: 'eye',   label: 'Shy: flees the ring, creeps to a quiet bell' },
  bold:    { icon: 'bolt',  label: 'Bold: charges the bell' },
  lazy:    { icon: 'moon',  label: 'Lazy: needs a close ring' },
};

// Rotating targeting tips (title screen + orders panel): teach the reads
// that passive play misses, shy stealth above all.
export const TIPS = [
  'Shy fish creep to a quiet bell: stop ringing, creep close, wait.',
  'BIG SURGE (two bolts) hits harder: release early, or gamble for line.',
  'Rare fish feint: a fake warn, then the real surge. Watch for FEINT!',
  'Harbor orders pay bonus coins: check the board before you cast.',
  'Heavy bells resist the current; rich bait holds fish against it.',
];
