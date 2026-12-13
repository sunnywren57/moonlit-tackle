// MOONLIT TACKLE — the almanac: 60 fish, 6 waters, 18 lures, gear, quests.
// Every species is original: name, palette, pattern, temper and taste.

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#b8c7c9', priceMul: 1, weightMul: 1 },
  { id: 'rare', label: 'Rare', color: '#57c8e8', priceMul: 2.6, weightMul: 1.5 },
  { id: 'epic', label: 'Epic', color: '#c792ff', priceMul: 5, weightMul: 2.3 },
  { id: 'legendary', label: 'Legendary', color: '#ffd257', priceMul: 9, weightMul: 3.2 },
];

// name, rarity(0-3), home water(0-5), lure taste, palette[back,belly,fin], pattern, sprite?
const F = [
  ['Pond Darter',0,0,'bug','#7fae6a','#e8e4c8','#4c7a3f','stripe'],['Mudskipper Pup',0,0,'bug','#8a7355','#d9c9a8','#5d4c36','spots'],
  ['Reed Minnow',0,0,'bug','#a8b86a','#f0eec8','#75854a','plain'],['Bubble Guppy',0,0,'shiny','#e8a2b8','#fdeef2','#c46a8a','spots'],
  ['Snail-Eater',0,0,'meat','#6a7a8a','#cfd8dc','#46525e','plain'],['Paddy Loach',0,0,'bug','#b89a5a','#f2e2b8','#8a6f3a','stripe'],
  ['Glass Tetra',0,0,'shiny','#9fd8e0','#ffffff','#5aa8b8','plain'],['Frogmouth Cat',0,0,'meat','#5d6e5a','#c2cdb8','#3d4a3a','spots'],
  ['Canal Perch',0,1,'shiny','#c2a15a','#f4e6c0','#96762f','stripe'],['Lantern Mothfish',0,1,'glow','#e0b45a','#fff2cf','#b8873a','spots'],
  ['Bridge Bream',0,1,'bug','#8a9a7a','#e6ead2','#5f7050','plain'],['Paper-Boat Tetra',0,1,'shiny','#e8e0d0','#ffffff','#b8a888','stripe'],
  ['Drain Eel Pup',0,1,'meat','#4a5a66','#a8b8c0','#2f3d46','plain'],['Silt Carp',0,1,'bug','#a8845a','#ecd9b0','#7a5c38','scales'],
  ['Mangrove Snapperlet',0,2,'meat','#c27a5a','#f4dcc8','#96543a','stripe'],['Root Crab-Eater',0,2,'meat','#7a6a9a','#d8d0ec','#55487a','spots'],
  ['Tidepool Blenny',0,2,'bug','#5aa88a','#d2f0e2','#3a7a62','plain'],['Saltmarsh Mullet',0,2,'bug','#9ab8b0','#eef4f0','#6a8a80','scales'],
  ['Falls Troutlet',0,3,'bug','#7ab8c9','#eef8fa','#4a8aa0','#spots'],['Foam Darter',0,3,'shiny','#c9d8e8','#ffffff','#8aa8c0','stripe'],
  ['Stone Loach',0,3,'meat','#6e6258','#d5cabd','#4a4038','spots'],['Mist Minnow',0,3,'glow','#b8c9d9','#f4f8fc','#8299ad','plain'],
  ['Bay Sardine',0,4,'shiny','#8fb4c9','#eef6fa','#5d869c','scales'],['Harbor Herring',0,4,'shiny','#a9c2cf','#f6fafc','#7795a5','plain'],
  ['Drift Mackerel',0,4,'meat','#4a7a9a','#d8ecf4','#2f5570','stripe'],['Sand Whiting',0,4,'bug','#d9c49a','#faf0dc','#b09468','plain'],
  ['Reef Damsel',0,5,'shiny','#4a9ad9','#d9f0fd','#2f6ea3','stripe'],['Coral Goby',0,5,'bug','#e08a5a','#fde8d9','#b45f36','spots'],
  ['Moon Wrasse Pup',0,5,'glow','#7a8ad9','#e2e8fd','#4f5fa8','plain'],['Shell Parrotlet',0,5,'bug','#5ac9a8','#e0faf2','#359a7c','scales'],
  ['Velvet Koi',1,0,'shiny','#d96a4a','#fde3d3','#a8432a','spots'],['Jade Pond Bass',1,0,'meat','#3f8a5f','#d9f0df','#27603f','stripe'],
  ['Firefly Barb',1,0,'glow','#c9b84a','#fdf6cf','#99862a','spots'],['Inkbrush Eel',1,1,'meat','#2f3542','#9aa4b8','#171c26','plain'],
  ['Golden Canal Carp',1,1,'bug','#d9a83a','#fdf0c9','#a87c22','scales'],['Festival Ribbonfish',1,1,'glow','#e86a9a','#fde3ee','#b84370','stripe'],
  ['Tiger Mangrove Pike',1,2,'meat','#b87a2f','#f6e3c2','#85571c','stripe'],['Blueclaw Croaker',1,2,'meat','#4a7ab8','#d9e8fa','#2f5485','spots'],
  ['Rainbow Falls Trout',1,3,'bug','#5aa8c9','#fde8f0','#c96a9a','spots'],['Crystal Cavefish',1,3,'glow','#a8d9e8','#ffffff','#6aa8bd','plain'],
  ['Silver Bay Tuna Pup',1,4,'meat','#7a9ab8','#eef4fa','#4f6e8a','stripe'],['Storm Petrel Fish',1,4,'shiny','#46586e','#c9d6e2','#2c3a4a','plain'],
  ['Sapphire Reef Tang',1,5,'shiny','#2f6ed9','#d9eafd','#1d4a96','stripe'],['Amber Anthias',1,5,'glow','#e8973a','#fdf0da','#b86a20','plain'],
  ['Moonpetal Lotus Carp',2,0,'glow','#e8b8d9','#fdf0f8','#b87aa8','spots'],['Thunderhead Catfish',2,1,'meat','#3a4a6e','#b8c6e2','#232f4a','spots'],
  ['Ghost Mangrove Ray',2,2,'meat','#9ab8ad','#eef6f2','#68857a','plain'],['Aurora Falls Salmon',2,3,'shiny','#c95a7a','#fde3ea','#8a3a55','scales'],
  ['Leviathan Mackerel',2,4,'meat','#2f5a7a','#cfe6f2','#1c3d55','stripe'],['Prism Reef Grouper',2,5,'shiny','#7a4ac9','#e8dcfd','#4f2c8a','spots'],
  ['Ember Snapper',2,2,'meat','#c23a2a','#f6c9a8','#7a1f14','scales','snapper'],
  ['Lantern Oracle',2,5,'glow','#1f6e6a','#a8e8dc','#0f4542','spots','lantern'],
  ['Jade Arowana Emperor',2,3,'shiny','#1f8a5f','#c9f2d9','#0f5c3d','scales','arowana'],
  ['Crescent Moon-Eel',3,1,'glow','#8a9ab0','#eef2fa','#4a5a75','spots','eel'],
  ['Starfall Ray',3,4,'glow','#4a3a8a','#c9bdf2','#2a1f5c','spots','ray'],
  ['Golden Veil Koi',3,0,'shiny','#d9a02a','#fdf3cf','#a87a14','scales','koi'],
  ['Old Man of the Reeds',3,0,'meat','#5a6e3a','#e2eac9','#38471f','stripe'],
  ['Widow of the Waterfall',3,3,'glow','#6e7ab8','#e8ecfd','#424c85','plain'],
  ['The Lantern Keeper',3,1,'glow','#c98a2a','#fdf0cf','#8a5c14','spots'],
  ['Grandmother Tide',3,4,'meat','#2a6e8a','#d3eef8','#17455c','scales'],
];

export const FISH = F.map((f, i) => ({
  id: i, name: f[0], rarity: f[1], water: f[2], taste: f[3],
  palette: [f[4], f[5], f[6]], pattern: f[7].replace('#', ''), sprite: f[8] || null,
  baseKg: 0.18 + f[1] * 0.85 + ((i * 37) % 10) / 14,
  temper: 0.35 + f[1] * 0.42 + ((i * 53) % 10) / 34, // fight strength
  depth: 0.72 + ((i * 29) % 10) / 26,               // body depth ratio
  length: 0.82 + ((i * 41) % 10) / 22,
}));

export const WATERS = [
  { name: 'Reed Pond', sub: 'still, fireflies, old koi', tint: 'rgba(46,110,80,0.20)', sky: '#123a33', unlock: 0, rareBonus: 0.0 },
  { name: 'Lantern Canal', sub: 'village glow on black water', tint: 'rgba(214,140,40,0.13)', sky: '#2a2438', unlock: 0, rareBonus: 0.02 },
  { name: 'Mangrove Roots', sub: 'tide pulls through the roots', tint: 'rgba(30,90,70,0.28)', sky: '#0f2f2c', unlock: 120, rareBonus: 0.05 },
  { name: 'Waterfall Pool', sub: 'cold foam, brave trout', tint: 'rgba(90,160,220,0.16)', sky: '#16324a', unlock: 300, rareBonus: 0.08 },
  { name: 'Open Bay', sub: 'swell, gulls asleep, big shadows', tint: 'rgba(40,80,160,0.20)', sky: '#122a4a', unlock: 650, rareBonus: 0.12 },
  { name: 'Moonlit Reef', sub: 'coral gardens under the moon', tint: 'rgba(120,80,220,0.16)', sky: '#241a4a', unlock: 1200, rareBonus: 0.18 },
];

export const LURES = [
  ['Bread Crumb', 'bug', 0], ['Cricket', 'bug', 25], ['Dragonfly', 'bug', 90],
  ['Silk Moth', 'bug', 240], ['Tin Spoon', 'shiny', 40], ['Mirror Minnow', 'shiny', 140],
  ['Glass Bead Rig', 'shiny', 320], ['Prism Spinner', 'shiny', 700],
  ['Shrimp Tail', 'meat', 60], ['Crab Chunk', 'meat', 180], ['Squid Strip', 'meat', 420],
  ['Bloodworm Bundle', 'meat', 850], ['Firefly Jar', 'glow', 200], ['Moon Moth', 'glow', 480],
  ['Phosphor Squid', 'glow', 950], ['Starlight Pearl', 'glow', 1600],
  ['Festival Ribbon', 'shiny', 1100], ['Grandmother\'s Knot', 'glow', 2400],
].map((l, i) => ({ id: i, name: l[0], kind: l[1], price: l[2],
  power: 0.35 + i * 0.055 })); // bite speed + rarity pull

export const GEAR = [
  { id: 'rod1', name: 'Bamboo Rod', price: 0, note: 'the one grandmother carved', reel: 1.0, line: 1.0 },
  { id: 'rod2', name: 'Riverbend Rod', price: 260, note: 'reels 25% faster', reel: 1.25, line: 1.15 },
  { id: 'rod3', name: 'Moonwood Rod', price: 780, note: 'reels 55% faster, kinder line', reel: 1.55, line: 1.4 },
  { id: 'rod4', name: 'Lantern Festival Rod', price: 1900, note: 'reels twice as fast', reel: 2.0, line: 1.8 },
  { id: 'line1', name: 'Hemp Line', price: 0, note: 'snaps if you bully it', reel: 1, line: 1.0 },
  { id: 'line2', name: 'Silk Line', price: 200, note: 'tension forgives +30%', reel: 1, line: 1.3 },
  { id: 'line3', name: 'Silverthread Line', price: 640, note: 'tension forgives +70%', reel: 1, line: 1.7 },
  { id: 'lamp1', name: 'Paper Lantern', price: 0, note: 'a warm little sun', reel: 1, line: 1 },
  { id: 'lamp2', name: 'Brass Storm Lantern', price: 340, note: 'glow draws rare fish', reel: 1, line: 1 },
  { id: 'lamp3', name: 'Moon Jar Lantern', price: 1100, note: 'the reef can see you coming', reel: 1, line: 1 },
];

export const QUESTS = [
  { text: 'Land 5 fish today', kind: 'count', goal: 5, reward: 60 },
  { text: 'Catch 2 Rare or better', kind: 'rare', goal: 2, reward: 120 },
  { text: 'Haul 8 kg of fish', kind: 'kg', goal: 8, reward: 150 },
  { text: 'Find 3 new species', kind: 'new', goal: 3, reward: 180 },
  { text: 'Earn 400 coins of catch', kind: 'value', goal: 400, reward: 200 },
  { text: 'Land 1 Epic or better', kind: 'epic', goal: 1, reward: 320 },
  { text: 'A perfect hook, then land it', kind: 'perfect', goal: 1, reward: 140 },
];

export const ZONES = [
  { name: 'the shallows', hint: 'small, eager fish', rare: -0.03 },
  { name: 'the reed edge', hint: 'ambush country', rare: 0.01 },
  { name: 'the lantern glow', hint: 'moths, minnows, magic', rare: 0.05 },
  { name: 'the deep channel', hint: 'big shadows live here', rare: 0.10 },
];

export const FESTIVAL_GOAL = 6000; // coins of lifetime catch by end of day 7
