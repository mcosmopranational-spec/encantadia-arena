export type FighterId =
  | 'mitena'
  | 'danaya'
  | 'alena'
  | 'amihan'
  | 'pirena'
  | 'minea'
  | 'cassiopea'
  | 'gargan'
  | 'adhara'
  | 'avria'
  | 'ether'
  | 'emre'
  | 'arde'
  | 'haliya'
  | 'agua'
  | 'alipato'
  | 'sari_a'
  | 'avilan'
  | 'lavanea'
  | 'celebes'
  | 'harahem'
  | 'erenea'
  | 'lira'
  | 'mira';

export type Difficulty = 'acolyte' | 'warlord' | 'abyssal';

export type MatchMode = '1v1' | '2v2';

export const WAND_FIGHTERS: ReadonlySet<FighterId> = new Set([
  'mitena',
  'adhara',
  'minea',
  'avria',
  'ether',
  'sari_a',
  'erenea',
]);

export function hasWandWeapon(id: FighterId): boolean {
  return WAND_FIGHTERS.has(id);
}

export const FOUR_SANGGRE_IDS: ReadonlySet<FighterId> = new Set([
  'pirena',
  'amihan',
  'alena',
  'danaya',
]);

export const NON_TRANSFORMING_FIGHTERS: ReadonlySet<FighterId> = new Set([
  // Bathaluman / Bathala without alternate transformation
  'emre',
  'arde',
  'haliya',
  'gargan',
]);

export function canFighterTransform(id: FighterId): boolean {
  return !NON_TRANSFORMING_FIGHTERS.has(id);
}

export function hasSanggreMagicCircle(id: FighterId): boolean {
  return FOUR_SANGGRE_IDS.has(id);
}

export type GamePhase =
  | 'title'
  | 'roundIntro'
  | 'fighting'
  | 'finishHim'
  | 'finisher'
  | 'roundOver'
  | 'paused'
  | 'matchOver';

export type FighterActionState =
  | 'idle'
  | 'move'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'heavy'
  | 'special'
  | 'ability1'
  | 'ability2'
  | 'beam'
  | 'outburst'
  | 'ultimate'
  | 'dash'
  | 'guard'
  | 'hitstun'
  | 'knockdown'
  | 'dizzy'
  | 'finisherExec'
  | 'finisherVictim'
  | 'transform'
  | 'victory'
  | 'defeat';

export type AbilityKind = 'strike' | 'wave' | 'beam' | 'outburst' | 'ultimate';

export interface AbilitySpec {
  slot: 1 | 2 | 3 | 4 | 5;
  name: string;
  shortLabel: string;
  kind: AbilityKind;
  cost: number;
  damage: number;
  cooldown: number;
  summary?: string;
}

export interface FighterProfile {
  id: FighterId;
  code: string;
  name: string;
  title: string;
  faction: string;
  weapon: string;
  specialName: string;
  finisherName: string;
  finisherType: 'shatter' | 'split' | 'decap' | 'heart';
  coinCost: number;
  accentHex: string;
  accentCss: string;
  maxHp: number;
  moveSpeed: number;
  attackSpeed: number;
  lightDamage: number;
  heavyDamage: number;
  specialDamage: number;
  reach: number;
  description: string;
  story: string;
  canTransform: boolean;
  hasMagicCircleTransform?: boolean;
  abilities: [AbilitySpec, AbilitySpec, AbilitySpec, AbilitySpec, AbilitySpec];
}

export const FIGHTER_ROSTER: Record<FighterId, FighterProfile> = {
  mitena: {
    id: 'mitena',
    code: '01',
    name: 'MITENA',
    title: 'Ice Queen of Mine-a-ve',
    faction: 'Mine-a-ve',
    weapon: 'Esperanto Wand',
    specialName: 'Esperanto Beam',
    finisherName: 'Mine-a-ve Absolute Zero',
    finisherType: 'shatter',
    coinCost: 30000,
    accentHex: '#38bdf8',
    accentCss: 'text-sky-400',
    maxHp: 200,
    moveSpeed: 5.25,
    attackSpeed: 1.08,
    lightDamage: 4,
    heavyDamage: 9,
    specialDamage: 13,
    reach: 2.4,
    description: 'Channels all glacial sorcery through the tip of her Esperanto wand—freezing, beaming, and shattering foes.',
    story: 'Born Cassiopea’s estranged twin cursed and cast beyond the northern frost, Mitena rose as the ruthless Ice Queen of Mine-a-ve. Claiming the enchanted spear-wand Esperanto from the frozen wastes, she swore vengeance against Lireo and seeks to smother all of Encantadia in endless winter.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Frost Chevron Fan', shortLabel: 'CHEVRON', kind: 'wave', cost: 15, damage: 7, cooldown: 5, summary: 'Launches an arrow-fan of piercing Mine-a-ve ice daggers.' },
      { slot: 2, name: 'Glacial Cage Prison', shortLabel: 'PRISON', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Erupts eight slanted crystal spikes sealing the opponent.' },
      { slot: 3, name: 'Esperanto Ice Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Fires a double-helix glacial ray from the Esperanto wand.' },
      { slot: 4, name: 'Snowflake Sigil Nova', shortLabel: 'SNOW', kind: 'outburst', cost: 30, damage: 14, cooldown: 15, summary: 'Expands a rotating ice snowflake shattering radial frost shards.' },
      { slot: 5, name: 'Cryo Crown Monolith', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 20, cooldown: 50, summary: 'Summons a floating ice crown raining 14 icicles into a glacier.' },
    ],
  },
  danaya: {
    id: 'danaya',
    code: '02',
    name: 'DANAYA',
    title: 'Keeper of the Earth Gem',
    faction: 'Lireo · Brilyante ng Lupa',
    weapon: 'Brilyante ng Lupa',
    specialName: 'Gaia Emerald Beam',
    finisherName: 'Tectonic Bisection',
    finisherType: 'split',
    coinCost: 0,
    accentHex: '#22c55e',
    accentCss: 'text-green-400',
    maxHp: 200,
    moveSpeed: 5.1,
    attackSpeed: 1.05,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 14,
    reach: 2.22,
    description: 'Sang’gre of Earth whose Brilyante ng Lupa commands seismic fissures, emerald beams, and crushing outbursts.',
    story: 'Youngest of Ynang Reyna Minea’s daughters and steadfast guardian of the Brilyante ng Lupa. Forged in discipline and unyielding loyalty to Lireo and Sapiro, Danaya speaks with the living earth itself—summoning stone monoliths and healing forests to defend her realm.',
    canTransform: true,
    hasMagicCircleTransform: true,
    abilities: [
      { slot: 1, name: 'Moss-Stone Boulder', shortLabel: 'BOULDER', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Tumbles a moss-covered rock boulder orbited by flying pebbles.' },
      { slot: 2, name: 'Stair-Step Monoliths', shortLabel: 'CRAG', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Raises five ascending stone monolith slabs straight ahead.' },
      { slot: 3, name: 'Brilyante Earth Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Unleashes a roaring emerald Brilyante beam with stone shards.' },
      { slot: 4, name: 'Blooming Vine Arches', shortLabel: 'VINES', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Bursts eight curved emerald vine-root arches outward.' },
      { slot: 5, name: 'Emerald Fist Cataclysm', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Drops a colossal stone fist slamming eight seismic slabs.' },
    ],
  },
  alena: {
    id: 'alena',
    code: '03',
    name: 'ALENA',
    title: 'Keeper of the Water Gem',
    faction: 'Adamya · Brilyante ng Tubig',
    weapon: 'Brilyante ng Tubig',
    specialName: 'Hydro Abyss Beam',
    finisherName: 'Maelstrom Shatter',
    finisherType: 'shatter',
    coinCost: 0,
    accentHex: '#06b6d4',
    accentCss: 'text-cyan-400',
    maxHp: 200,
    moveSpeed: 5.4,
    attackSpeed: 1.12,
    lightDamage: 4,
    heavyDamage: 9,
    specialDamage: 13,
    reach: 2.38,
    description: 'Sang’gre of Water who wields the Brilyante ng Tubig to unleash tidal spears, hydro beams, and surging outbursts.',
    story: 'Blessed with an enchanting voice that calms raging seas and pierces hardened hearts, Sang’gre Alena guards the Brilyante ng Tubig. Enduring heartbreak and exile from Adamya to Lireo, her gentle compassion turns into an unstoppable oceanic maelstrom when her loved ones are threatened.',
    canTransform: true,
    hasMagicCircleTransform: true,
    abilities: [
      { slot: 1, name: 'Adamya Pearl Trio', shortLabel: 'PEARLS', kind: 'wave', cost: 15, damage: 7, cooldown: 5, summary: 'Sends three bobbing ocean pearls encircled by splash rings.' },
      { slot: 2, name: 'Curved Tidal Arch', shortLabel: 'ARCH', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Sweeps a towering curved sea wave cresting over the foe.' },
      { slot: 3, name: 'Hydro Abyss Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Blasts a spiraling torrent beam from the Brilyante ng Tubig.' },
      { slot: 4, name: 'Twin Water Funnels', shortLabel: 'FUNNEL', kind: 'outburst', cost: 30, damage: 14, cooldown: 15, summary: 'Spins double counter-rotating hydro funnels around Alena.' },
      { slot: 5, name: 'Sea-Serpent Coil', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 20, cooldown: 50, summary: 'Summons a coiling 3D water-ring serpent crashing on impact.' },
    ],
  },
  amihan: {
    id: 'amihan',
    code: '04',
    name: 'AMIHAN',
    title: 'Keeper of the Air Gem',
    faction: 'Lireo · Brilyante ng Hangin',
    weapon: 'Brilyante ng Hangin',
    specialName: 'Zephyr Cyclone Beam',
    finisherName: 'Tempest Beheading',
    finisherType: 'decap',
    coinCost: 0,
    accentHex: '#93c5fd',
    accentCss: 'text-blue-300',
    maxHp: 200,
    moveSpeed: 5.85,
    attackSpeed: 1.2,
    lightDamage: 4,
    heavyDamage: 9,
    specialDamage: 12,
    reach: 2.25,
    description: 'Queen of Lireo and keeper of the Air Gem, striking at blinding wind speed with cyclone beams and gale outbursts.',
    story: 'Chosen successor to the throne of Lireo and keeper of the Brilyante ng Hangin. Amihan soared through battlefields as a noble Hara and devoted mother to Lira, even ascending as an Ivtre spirit to protect Encantadia when dark forces besieged her kingdom.',
    canTransform: true,
    hasMagicCircleTransform: true,
    abilities: [
      { slot: 1, name: 'Gale Boomerang Crescent', shortLabel: 'GALE', kind: 'wave', cost: 15, damage: 7, cooldown: 5, summary: 'Hurls a wide horizontal crescent wind blade spinning forward.' },
      { slot: 2, name: 'Cascading Wind Hoops', shortLabel: 'HOOPS', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Launches five expanding sky hoops cutting through the air.' },
      { slot: 3, name: 'Zephyr Cyclone Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 12, cooldown: 15, summary: 'Projects a roaring sky-blue cyclone beam that shreds guards.' },
      { slot: 4, name: 'Six-Band Cyclone', shortLabel: 'TEMPEST', kind: 'outburst', cost: 30, damage: 14, cooldown: 15, summary: 'Forms an inverted conical six-ring hurricane twisting skyward.' },
      { slot: 5, name: 'Parting Sky-Rings', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 20, cooldown: 50, summary: 'Opens twin sky rings raining ten luminous wind-feather spears.' },
    ],
  },
  pirena: {
    id: 'pirena',
    code: '05',
    name: 'PIRENA',
    title: 'Keeper of the Fire Gem',
    faction: 'Hathoria · Brilyante ng Apoy',
    weapon: 'Brilyante ng Apoy',
    specialName: 'Solar Flare Beam',
    finisherName: 'Ashen Heart Rip',
    finisherType: 'heart',
    coinCost: 0,
    accentHex: '#ef4444',
    accentCss: 'text-red-500',
    maxHp: 200,
    moveSpeed: 5.55,
    attackSpeed: 1.15,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.2,
    description: 'Fierce Sang’gre of Fire armed with twin Hathor sabers, scorching solar beams, and volcanic fire outbursts.',
    story: 'Eldest daughter of Minea and proud princess of Hathoria, Pirena stole the Brilyante ng Apoy in a bid to claim the Lirean crown she believed was hers by birthright. Tempered by betrayal and the love of her daughter Mira, her blazing ambition evolved into fierce devotion to her sisters.',
    canTransform: true,
    hasMagicCircleTransform: true,
    abilities: [
      { slot: 1, name: 'Twin Fire Scythes', shortLabel: 'SCYTHE', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Spins X-crossed crimson flame scythe blades slicing forward.' },
      { slot: 2, name: 'V-Wall Flame Ribbons', shortLabel: 'WALL', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Drives diagonal V-shaped walls of roaring Hathor fire ahead.' },
      { slot: 3, name: 'Solar Flare Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Unleashes a searing crimson-gold Brilyante ng Apoy laser.' },
      { slot: 4, name: 'Phoenix Fire Wings', shortLabel: 'WINGS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Spreads twin flapping phoenix wings erupting golden embers.' },
      { slot: 5, name: 'Supernova Ring-Sun', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Collapses a burning sun ring into a sky-high flame column.' },
    ],
  },
  minea: {
    id: 'minea',
    code: '06',
    name: 'MINEA',
    title: 'Ynang Reyna · 4 Elements',
    faction: 'Lireo · Mother Gem',
    weapon: 'Four-Element Scepter',
    specialName: 'Four-Gem Prism Beam',
    finisherName: 'Ynang Reyna Decree',
    finisherType: 'decap',
    coinCost: 50000,
    accentHex: '#f59e0b',
    accentCss: 'text-amber-400',
    maxHp: 200,
    moveSpeed: 5.3,
    attackSpeed: 1.1,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.38,
    description: 'Revered Ynang Reyna uniting Fire, Air, Water, and Earth inside her royal scepter for prism beams and royal outbursts.',
    story: 'Beloved Ynang Reyna of Lireo who entrusted the four Brilyante to her daughters Pirena, Amihan, Alena, and Danaya. Wise, merciful, and unmatched in mastery of the Mother Gem’s unified elements, Minea’s legacy still guides every Sang’gre through Encantadia’s darkest hours.',
    canTransform: true,
    hasMagicCircleTransform: true,
    abilities: [
      { slot: 1, name: 'Four-Gem Spiral', shortLabel: 'GEMS', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Spirals four miniature elemental crystals forward in unison.' },
      { slot: 2, name: 'Prism Diamond Star', shortLabel: 'PRISM', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Expands a four-point royal diamond star flashing all elements.' },
      { slot: 3, name: 'Four-Gem Prism Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Channels all four gems into a dazzling rainbow-ringed beam.' },
      { slot: 4, name: 'Cardinal Gem Obelisks', shortLabel: 'OBELISK', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Raises four cardinal Fire, Air, Water, Earth obelisks & halo.' },
      { slot: 5, name: 'Inang Brilyante Core', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Converges four elemental rings into a radiant dodecahedron core.' },
    ],
  },
  cassiopea: {
    id: 'cassiopea',
    code: '07',
    name: 'CASSIOPEA',
    title: 'First Queen & Seer',
    faction: 'Mata · Seer Orb',
    weapon: 'Seer Orb & Eye of Mata',
    specialName: 'Oracle Starlight Beam',
    finisherName: 'Kabilan Soul Sever',
    finisherType: 'heart',
    coinCost: 50000,
    accentHex: '#c4b5fd',
    accentCss: 'text-violet-300',
    maxHp: 200,
    moveSpeed: 5.45,
    attackSpeed: 1.14,
    lightDamage: 4,
    heavyDamage: 10,
    specialDamage: 13,
    reach: 2.32,
    description: 'Immortal Mata of Encantadia wielding the legendary Kabilan blade, oracle starlight beams, and prophetic outbursts.',
    story: 'First Queen of Lireo who shattered the Inang Brilyante with the sacred sword Kabilan to prevent Adhara’s tyranny—birthing the four elemental gems. Blessed with the prophetic Eye of the Mata, Cassiopea watches over Encantadia across centuries from her starlit island.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Prophetic Rune Cards', shortLabel: 'RUNES', kind: 'wave', cost: 15, damage: 7, cooldown: 5, summary: 'Deals three staggered spinning tarot diamond cards ahead.' },
      { slot: 2, name: 'Kabilan Scissor Slash', shortLabel: 'KABILAN', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Snaps twin violet-silver crescent arcs in an X-cut.' },
      { slot: 3, name: 'Oracle Starlight Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Unleashes a prophetic violet-silver ray from her Seer Orb.' },
      { slot: 4, name: 'Astrolabe Gimbal Seal', shortLabel: 'ASTRO', kind: 'outburst', cost: 30, damage: 14, cooldown: 15, summary: 'Spins three interlocking gyroscopic astrolabe rings.' },
      { slot: 5, name: 'Eye of the Mata', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 20, cooldown: 50, summary: 'Opens a golden iris mandala framed by a glowing crescent moon.' },
    ],
  },
  gargan: {
    id: 'gargan',
    code: '08',
    name: 'GARGAN',
    title: 'Wielder of the Dark Gem',
    faction: 'Kera · Brilyante ng Kadiliman',
    weapon: 'Dark Gem',
    specialName: 'Abyssal Dark Beam',
    finisherName: 'Void Guillotine',
    finisherType: 'split',
    coinCost: 150000,
    accentHex: '#9333ea',
    accentCss: 'text-purple-500',
    maxHp: 300,
    moveSpeed: 4.85,
    attackSpeed: 0.98,
    lightDamage: 6,
    heavyDamage: 12,
    specialDamage: 15,
    reach: 2.48,
    description: 'Dread master of the Dark Gem cleaving armor with a towering void claymore, shadow beams, and nightmare outbursts.',
    story: 'Ruthless warlord bound to the Brilyante ng Kadiliman, Gargan marches out of the abyss clad in void-forged obsidian armor. Every swing of his colossal claymore swallows light and shatters earthly kingdoms under the shadow of the Dark Gem.',
    canTransform: false,
    abilities: [
      { slot: 1, name: 'Obsidian Claymore Arc', shortLabel: 'ARC', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Cleaves a jagged void greatsword crescent trailing dark shards.' },
      { slot: 2, name: 'Abyssal Guillotine', shortLabel: 'SLAY', kind: 'strike', cost: 20, damage: 12, cooldown: 9, summary: 'Drops a colossal dark-amethyst guillotine blade from the sky.' },
      { slot: 3, name: 'Dark Gem Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Fires a towering purple-crimson beam from the Dark Gem.' },
      { slot: 4, name: 'Nightmare Rift Dome', shortLabel: 'RIFT', kind: 'outburst', cost: 30, damage: 16, cooldown: 15, summary: 'Expands a fractured eclipse dome ringed by eight obsidian fangs.' },
      { slot: 5, name: 'Eclipse Cataclysm Gate', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 22, cooldown: 50, summary: 'Opens a void-rift portal firing ten jagged dark-gem meteors.' },
    ],
  },
  adhara: {
    id: 'adhara',
    code: '09',
    name: 'ADHARA',
    title: 'Soul Keeper of Etheria',
    faction: 'Etheria · Soul Warden',
    weapon: 'Soul-Cage Wand',
    specialName: 'Spectral Soul Beam',
    finisherName: 'Soul-Heart Extraction',
    finisherType: 'heart',
    coinCost: 40000,
    accentHex: '#9333ea',
    accentCss: 'text-purple-400',
    maxHp: 200,
    moveSpeed: 5.55,
    attackSpeed: 1.16,
    lightDamage: 4,
    heavyDamage: 10,
    specialDamage: 13,
    reach: 2.45,
    description: 'Cruel Etherian sorceress harvesting fallen Ivtre spirits with her soul scythe, phantom beams, and banshee outbursts.',
    story: 'Ancient Diwata warlord whose lust for the Inang Brilyante sparked the Great War that forced Cassiopea to split the Mother Gem. Even after defeat and imprisonment in Carcero, Adhara’s soul-cage wand traps wandering Ivtre to fuel her immortal sorcery.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Cursed Soul Lantern', shortLabel: 'LANTERN', kind: 'wave', cost: 15, damage: 7, cooldown: 5, summary: 'Sends a haunting lantern orb trailed by three talisman strips.' },
      { slot: 2, name: 'Spectral Hook Chains', shortLabel: 'HOOKS', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Closes six curved spectral hook chains inward around the foe.' },
      { slot: 3, name: 'Spectral Soul Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Drains vitality with a piercing dark-purple soul torrent beam.' },
      { slot: 4, name: 'Cursed Pentagram', shortLabel: 'HEX', kind: 'outburst', cost: 30, damage: 14, cooldown: 15, summary: 'Stamps a magenta pentagram lifting five cursed needle-pillars.' },
      { slot: 5, name: 'Soul-Stealing Vortex', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 20, cooldown: 50, summary: 'Opens a violet portal yanking twelve screaming soul orbs inside.' },
    ],
  },
  avria: {
    id: 'avria',
    code: '10',
    name: 'AVRIA',
    title: 'Empress of Darkness Magic',
    faction: 'Etheria · Hara',
    weapon: 'Darkness Scepter & Crown',
    specialName: 'Etheria Hex Beam',
    finisherName: 'Imperial Execution',
    finisherType: 'decap',
    coinCost: 60000,
    accentHex: '#a855f7',
    accentCss: 'text-purple-400',
    maxHp: 200,
    moveSpeed: 5.4,
    attackSpeed: 1.12,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.35,
    description: 'Supreme Hara of fallen Etheria channeling forbidden dark-magic scepter rays, crimson hexes, and malice outbursts.',
    story: 'Haughty Empress of the vanished empire of Etheria, resurrected by the serpent goddess Ether to reclaim absolute dominion over Encantadia. Wielding forbidden crimson hexes and temporal manipulation, Avria bends lesser kingdoms to her imperial will.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Imperial Hex Fan', shortLabel: 'HEX', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Flings five spinning crimson-violet Etherian mirror sigils.' },
      { slot: 2, name: 'Chrono-Curse Mirrors', shortLabel: 'MIRROR', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Opens three floating hex mirrors firing converging crimson arcs.' },
      { slot: 3, name: 'Darkness Magic Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Projects a devastating crimson darkness beam across the stage.' },
      { slot: 4, name: 'Empress Malice Crown', shortLabel: 'CROWN', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Raises a rotating spiked crimson-gold crown of dark energy.' },
      { slot: 5, name: 'Tyranny of Etheria', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Drops an inverted obsidian spire through three clockwork hex rings.' },
    ],
  },
  ether: {
    id: 'ether',
    code: '11',
    name: 'ETHER',
    title: 'Serpent Goddess · Poison Curse',
    faction: 'Bathaluman · Etheria',
    weapon: 'Venom Serpent Staff',
    specialName: 'Basilisk Venom Beam',
    finisherName: 'Cursed Heart Extraction',
    finisherType: 'heart',
    coinCost: 100000,
    accentHex: '#10b981',
    accentCss: 'text-emerald-400',
    maxHp: 300,
    moveSpeed: 5.7,
    attackSpeed: 1.18,
    lightDamage: 4,
    heavyDamage: 9,
    specialDamage: 14,
    reach: 2.38,
    description: 'Serpent Bathaluman of dark curses, striking with venomous fangs, basilisk acid beams, and toxic plague outbursts.',
    story: 'Rebellious Bathaluman patroness of Etheria who clashed against Emre after her realm fell. Taking the guise of a massive purple serpent or a venomous queen with her cobra staff, Ether weaves treacherous bargains, deadly curses, and basilisk poison.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Twin Venom Helices', shortLabel: 'HELIX', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Launches twin corkscrewing emerald-violet poison ribbons.' },
      { slot: 2, name: 'Flared Cobra Hood', shortLabel: 'COBRA', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Unfurls a giant cobra-hood fan radiating venomous energy.' },
      { slot: 3, name: 'Basilisk Curse Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 13, cooldown: 15, summary: 'Streams a blistering lime-emerald basilisk beam from her staff.' },
      { slot: 4, name: 'Undulating Serpent Coils', shortLabel: 'COILS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Wraps the arena in four stacked undulating serpent rings.' },
      { slot: 5, name: 'Ouroboros Viper Wheel', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Spins a vertical ouroboros wheel firing eight viper bolts.' },
    ],
  },
  emre: {
    id: 'emre',
    code: '12',
    name: 'EMRE',
    title: 'Divine Bathala of Devas',
    faction: 'Devas · Supreme God',
    weapon: 'Devas Sun Halo & Light',
    specialName: 'Devas Divine Beam',
    finisherName: 'Heavenly Shatter',
    finisherType: 'shatter',
    coinCost: 100000,
    accentHex: '#facc15',
    accentCss: 'text-yellow-300',
    maxHp: 300,
    moveSpeed: 5.2,
    attackSpeed: 1.08,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 15,
    reach: 2.46,
    description: 'Supreme Bathala of Devas descending in golden celestial radiance with divine spears, sun beams, and holy outbursts.',
    story: 'Benevolent Creator-Bathala who shaped Encantadia, breathed life into the Diwata, and reigns over the righteous afterlife of Devas. When the balance of creation trembles under Ether or Arde, Emre descends wreathed in blinding solar gold to pass divine judgment.',
    canTransform: false,
    abilities: [
      { slot: 1, name: 'Celestial Halo Javelin', shortLabel: 'JAVELIN', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Fires a golden light javelin ringed by floating halo cuffs.' },
      { slot: 2, name: 'Temple Halo Gate', shortLabel: 'SANCTUM', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Raises an arched golden temple portal blasting holy light.' },
      { slot: 3, name: 'Bathala Divine Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 15, cooldown: 15, summary: 'Projects a blinding solar-gold beam from the heavens of Devas.' },
      { slot: 4, name: 'Ascending Sun-Halos', shortLabel: 'HALOS', kind: 'outburst', cost: 30, damage: 16, cooldown: 15, summary: 'Lifts three stacked golden sun-halos radiating upward.' },
      { slot: 5, name: 'Bathala Cross-Star', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 22, cooldown: 50, summary: 'Ignites a celestial cross-star shooting eight sun-ray spears.' },
    ],
  },
  arde: {
    id: 'arde',
    code: '13',
    name: 'ARDE',
    title: 'Dragon God of Balaak Fire',
    faction: 'Balaak · Dragon Bathala',
    weapon: 'Balaak Dragonflame & Wings',
    specialName: 'Dragonfire Breath Beam',
    finisherName: 'Balaak Wyrm Bisection',
    finisherType: 'split',
    coinCost: 100000,
    accentHex: '#f97316',
    accentCss: 'text-orange-500',
    maxHp: 300,
    moveSpeed: 4.75,
    attackSpeed: 0.96,
    lightDamage: 7,
    heavyDamage: 13,
    specialDamage: 16,
    reach: 2.5,
    description: 'Winged dragon-god guardian of Balaak unleashing searing dragon-breath beams, molten axe cleaves, and pyroclastic outbursts.',
    story: 'Once one of the three celestial Bathala until his wrath against Emre cast him into the underworld of Balaak. Transformed into an iron-scaled dragon warden of wicked souls, Arde’s fiery breath and molten greataxe incinerate anyone foolish enough to defy the abyss.',
    canTransform: false,
    abilities: [
      { slot: 1, name: 'Volcanic Bone-Fangs', shortLabel: 'FANGS', kind: 'wave', cost: 15, damage: 9, cooldown: 5, summary: 'Hurls three tumbling curved magma-tipped dragon fangs.' },
      { slot: 2, name: 'Triple Dragon Claws', shortLabel: 'CLAWS', kind: 'strike', cost: 20, damage: 12, cooldown: 9, summary: 'Rips three parallel molten dragon-claw slash ribbons forward.' },
      { slot: 3, name: 'Dragonfire Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 15, cooldown: 15, summary: 'Breathes an incandescent torrent of Balaak dragonfire.' },
      { slot: 4, name: 'Brimstone Ribcage', shortLabel: 'RIBCAGE', kind: 'outburst', cost: 30, damage: 16, cooldown: 15, summary: 'Erupts ten curving fiery ribcage pillars encircling the foe.' },
      { slot: 5, name: 'Wyrm Maw Snap', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 23, cooldown: 50, summary: 'Slams a ring of twelve colossal dragon teeth downward.' },
    ],
  },
  haliya: {
    id: 'haliya',
    code: '14',
    name: 'HALIYA',
    title: 'Moon Keeper · Bathaluman',
    faction: 'Celestial · Crescent Moon',
    weapon: 'Crescent Moon Aura',
    specialName: 'Silver Moonlight Beam',
    finisherName: 'Lunar Eclipse Sever',
    finisherType: 'decap',
    coinCost: 150000,
    accentHex: '#67e8f9',
    accentCss: 'text-cyan-200',
    maxHp: 300,
    moveSpeed: 5.6,
    attackSpeed: 1.16,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.38,
    description: 'Masked Bathaluman of the twin moons wielding a luminous crescent chakram, silver moonlight beams, and lunar outbursts.',
    story: 'Mysterious goddess of Encantadia’s twin moons who dwells in solitude beyond the stars. Wielding a razor-bright crescent chakram, Haliya answers the prayers of worthy Sang’gre—lending celestial moonlight to repel the serpents of Etheria and monsters of the night.',
    canTransform: false,
    abilities: [
      { slot: 1, name: 'Lunar Crescent Chakram', shortLabel: 'CHAKRAM', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Flings a spinning silver crescent moon blade across the stage.' },
      { slot: 2, name: 'Twin Eclipse Blades', shortLabel: 'ECLIPSE', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Crosses opposing white-cyan and obsidian eclipse arcs.' },
      { slot: 3, name: 'Moonlight Ray Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Channels a pure lunar silver-cyan laser from the Twin Moons.' },
      { slot: 4, name: 'Orbiting Twin Moons', shortLabel: 'MOONS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Summons two luminous miniature moons orbiting at high speed.' },
      { slot: 5, name: 'Rising Eclipse Orb', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Lifts a full glowing moon encircled by three eclipse rings.' },
    ],
  },
  agua: {
    id: 'agua',
    code: '15',
    name: 'AGUA',
    title: 'Kambal-diwa ng Tubig',
    faction: 'Lireo · Brilyante ng Tubig',
    weapon: 'Crystal Water Brilyante',
    specialName: 'Tidal Torrent Beam',
    finisherName: 'Hydro Maelstrom Shatter',
    finisherType: 'shatter',
    coinCost: 70000,
    accentHex: '#0284c7',
    accentCss: 'text-sky-600',
    maxHp: 250,
    moveSpeed: 5.5,
    attackSpeed: 1.15,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.38,
    description: 'Kambal-diwa of the Water Gem wielding crystalline water tridents, torrential tidal beams, and roaring whirlpool outbursts.',
    story: 'Living twin-spirit born inside the Brilyante ng Tubig to mirror its pure, ever-flowing essence. Fluid yet relentless, Agua manifests beside rightful keepers in times of peril—summoning abyssal tridents and roaring ocean geysers.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Aqua Trident Lance', shortLabel: 'TRIDENT', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Launches a translucent water trident wearing three ripple collars.' },
      { slot: 2, name: 'Spiral Bubble Columns', shortLabel: 'BUBBLES', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Raises three spiraling columns of sea bubbles in triangle formation.' },
      { slot: 3, name: 'Tidal Torrent Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Projects a high-pressure crystalline water beam.' },
      { slot: 4, name: 'Nacreous Shell Bloom', shortLabel: 'SHELL', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Opens seven iridescent scalloped sea-shell petals outward.' },
      { slot: 5, name: 'Abyssal Water-Wheel', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Drives a towering vertical rolling water-wheel vortex forward.' },
    ],
  },
  alipato: {
    id: 'alipato',
    code: '16',
    name: 'ALIPATO',
    title: 'Kambal-diwa ng Apoy',
    faction: 'Hathoria · Brilyante ng Apoy',
    weapon: 'Pyre Spark Core',
    specialName: 'Blazing Pyre Beam',
    finisherName: 'Infernal Spark Decapitation',
    finisherType: 'decap',
    coinCost: 70000,
    accentHex: '#ff4500',
    accentCss: 'text-orange-600',
    maxHp: 250,
    moveSpeed: 5.65,
    attackSpeed: 1.18,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 15,
    reach: 2.25,
    description: 'Kambal-diwa of the Fire Gem armed with spark daggers, incandescent pyre beams, and roaring volcanic fire outbursts.',
    story: 'Fiery Kambal-diwa forged within the heart of the Brilyante ng Apoy. Restless as a leaping spark and fiercely protective of the Fire Gem’s chosen bearer, Alipato ignites twin daggers in blinding flame to purge shadows across Hathoria and Lireo.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Zigzag Firefly Darts', shortLabel: 'DARTS', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Fires six darting spark-fireflies zigzagging across the arena.' },
      { slot: 2, name: 'Blazing Fire Pinwheel', shortLabel: 'WHEEL', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Rolls a spinning four-blade crimson-gold flame pinwheel.' },
      { slot: 3, name: 'Blazing Pyre Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Unleashes a roaring crimson-orange fire beam.' },
      { slot: 4, name: 'Helix Lantern Orbs', shortLabel: 'LANTERN', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Floats eight glowing ember lanterns rising in a double helix.' },
      { slot: 5, name: 'Converging Fire-Daggers', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Circles six blazing daggers before slamming them inward.' },
    ],
  },
  sari_a: {
    id: 'sari_a',
    code: '17',
    name: 'SARI-A',
    title: 'Kambal-diwa ng Gubat',
    faction: 'Adamya · Brilyante ng Lupa',
    weapon: 'Gaia Nature Scepter',
    specialName: 'Emerald Root Beam',
    finisherName: 'Gaia Root Extraction',
    finisherType: 'heart',
    coinCost: 70000,
    accentHex: '#22c55e',
    accentCss: 'text-emerald-400',
    maxHp: 250,
    moveSpeed: 5.4,
    attackSpeed: 1.12,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.35,
    description: 'Kambal-diwa of the Nature and Earth Gem wielding Gaia scepters, emerald root beams, and forest vine outbursts.',
    story: 'Gentle yet unbreakable Kambal-diwa dwelling within the Brilyante ng Lupa. Guardian of sacred groves and ancient beasts, Sari-a awakens the emerald World Tree’s roots whenever greed or blight threatens to scar Encantadia’s soil.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Emerald Leaf Ring', shortLabel: 'LEAVES', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Spins a horizontal wheel of six razor-sharp leaf blades.' },
      { slot: 2, name: 'Lotus Petal Trap', shortLabel: 'LOTUS', kind: 'strike', cost: 20, damage: 10, cooldown: 9, summary: 'Blooms eight emerald-gold lotus petals snapping shut on foes.' },
      { slot: 3, name: 'Emerald Root Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Channels a vibrant green emerald-nature laser beam.' },
      { slot: 4, name: 'Helical Firefly Spores', shortLabel: 'SPORES', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Swirls ten luminous forest diamond-fireflies skyward.' },
      { slot: 5, name: 'Grand Forest Blossom', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Unfurls a giant double-layered 16-petal emerald flower.' },
    ],
  },
  avilan: {
    id: 'avilan',
    code: '18',
    name: 'AVILAN',
    title: 'Mulawin Warrior · Sky Guardian',
    faction: 'Mulawin · Avian Kingdom',
    weapon: 'Mulawin Sky Wings',
    specialName: 'Celestial Gale Strike',
    finisherName: 'Avian Severance',
    finisherType: 'decap',
    coinCost: 25000,
    accentHex: '#38bdf8',
    accentCss: 'text-sky-300',
    maxHp: 200,
    moveSpeed: 5.8,
    attackSpeed: 1.18,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 14,
    reach: 2.3,
    description: 'Fierce Mulawin warrior with majestic human-bird wings, agile flight combat, and sharp wing blades.',
    story: 'Sworn sky sentinel of Avila and the Mulawin tribes, Avilan commands the winds above Encantadia’s mountain peaks. Lending swift aerial might to the Sang’gre whenever evil stirs, his steel-edged pinions cleave storm clouds and foes alike.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Mulawin Quill Arrowhead', shortLabel: 'QUILLS', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Launches five white-gold feather quills in a piercing V-wedge.' },
      { slot: 2, name: 'Broad Wing Sweep', shortLabel: 'WING', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Slices wide with a massive feathered pinion blade arc.' },
      { slot: 3, name: 'Sky Stream Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Unleashes a focused beam of high-pressure blue sky energy.' },
      { slot: 4, name: 'Quill-Feather Dome', shortLabel: 'DOME', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Spins a protective vortex dome of fourteen razor feathers.' },
      { slot: 5, name: 'Avila Sky-Crest Rain', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 22, cooldown: 50, summary: 'Raises a golden V-crest raining twelve celestial quills.' },
    ],
  },
  lavanea: {
    id: 'lavanea',
    code: '19',
    name: 'LAVANEA',
    title: 'Sinaunang Kambal-Diwa ng Apoy',
    faction: 'Sinaunang Brilyante · Apoy',
    weapon: 'Primordial Flame Core',
    specialName: 'Unang Liyab ng Apoy',
    finisherName: 'Ancient Solar Cremation',
    finisherType: 'heart',
    coinCost: 70000,
    accentHex: '#f97316',
    accentCss: 'text-orange-400',
    maxHp: 250,
    moveSpeed: 5.5,
    attackSpeed: 1.12,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 15,
    reach: 2.38,
    description: 'Ancient primordial spirit of the Fire Gem commanding living volcanic embers, radiant solar crown, and molten magma robes.',
    story: 'Born during the dawn of the Inang Brilyante, Lavanea remembers the first volcano that forged Hathoria’s iron. As the primordial Kambal-diwa of Fire, she tests every would-be wielder with trials of roaring caldera fury before granting her full flame.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Ringed Molten Core', shortLabel: 'CORE', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Hurls a white-hot magma core orbited by tilted ember debris.' },
      { slot: 2, name: 'Obsidian Magma Arches', shortLabel: 'ARCHES', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Leapfrogs three glowing obsidian-lava archways forward.' },
      { slot: 3, name: 'Brilyante Flame Ray', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 15, cooldown: 15, summary: 'Projects a focused primordial fire ray with Brilyante seal.' },
      { slot: 4, name: 'Solar Corona Wheel', shortLabel: 'CORONA', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Ignites a spinning 12-point solar corona wheel overhead.' },
      { slot: 5, name: 'Caldera Lava Arcs', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 22, cooldown: 50, summary: 'Cracks a giant magma sphere erupting six parabolic lava arcs.' },
    ],
  },
  celebes: {
    id: 'celebes',
    code: '20',
    name: 'CELEBES',
    title: 'Sinaunang Kambal-Diwa ng Tubig (Celebrate)',
    faction: 'Sinaunang Brilyante · Tubig',
    weapon: 'Abyssal Pearl Tide',
    specialName: 'Unang Agos ng Karagatan',
    finisherName: 'Primordial Abyss Crush',
    finisherType: 'shatter',
    coinCost: 70000,
    accentHex: '#0ea5e9',
    accentCss: 'text-sky-400',
    maxHp: 250,
    moveSpeed: 5.45,
    attackSpeed: 1.1,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.4,
    description: 'Ancient primordial spirit of the Water Gem commanding pearl-beaded tides, translucent organza veils, and deep ocean currents.',
    story: 'Oldest sentinel of Encantadia’s uncharted trenches and pearl-lined tides, Celebes embodies the untamed mercy and wrath of the first seas. When darkness stains the waters, she rises from the Brilyante ng Tubig to sweep invaders beneath crushing currents.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Bioluminescent Jelly', shortLabel: 'JELLY', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Sends a pulsing deep-sea jellyfish bell trailing four tentacles.' },
      { slot: 2, name: 'Sapphire Pressure Ring', shortLabel: 'PRESSURE', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Rolls a crushing horizontal sapphire torus wave forward.' },
      { slot: 3, name: 'Ancient Hydro Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Fires a high-pressure ocean current centered in the Water Gem.' },
      { slot: 4, name: 'Deep-Sea Abyss Orbs', shortLabel: 'ORBS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Floats ten bobbing cyan bioluminescent spheres around Celebes.' },
      { slot: 5, name: 'Indigo Hourglass Funnel', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Twists a shimmering indigo abyssal hourglass funnel overhead.' },
    ],
  },
  harahem: {
    id: 'harahem',
    code: '21',
    name: 'HARAHEM',
    title: 'Sinaunang Kambal-Diwa ng Lupa',
    faction: 'Sinaunang Brilyante · Lupa',
    weapon: 'Monolith Earth Core',
    specialName: 'Tectonic Root Quake',
    finisherName: 'Continental Rupture',
    finisherType: 'split',
    coinCost: 70000,
    accentHex: '#22c55e',
    accentCss: 'text-emerald-400',
    maxHp: 250,
    moveSpeed: 4.85,
    attackSpeed: 1.0,
    lightDamage: 6,
    heavyDamage: 12,
    specialDamage: 15,
    reach: 2.42,
    description: 'Ancient primordial spirit of the Earth Gem adorned in horned bronze regalia, ivory priestess robes, and embroidered golden tabard.',
    story: 'Carved from the bedrock of Encantadia’s oldest mountains, Harahem has witnessed empires rise and crumble to dust. Her primeval command over granite spires and emerald telluric veins makes her an immovable fortress on the battlefield.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Bronze Crescent Horns', shortLabel: 'HORNS', kind: 'wave', cost: 15, damage: 9, cooldown: 5, summary: 'Hurls twin curved bronze-emerald crescent horns side by side.' },
      { slot: 2, name: 'Staggered Stone Gates', shortLabel: 'TORII', kind: 'strike', cost: 20, damage: 12, cooldown: 9, summary: 'Raises three staggered ancient stone torii arches ahead.' },
      { slot: 3, name: 'Gaia Monolith Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 15, cooldown: 15, summary: 'Focuses raw telluric earth-green energy through the Earth Gem.' },
      { slot: 4, name: 'Jade Pillar Sanctuary', shortLabel: 'PILLARS', kind: 'outburst', cost: 30, damage: 16, cooldown: 15, summary: 'Summons six octagonal mossy-jade pillars encircled in gold.' },
      { slot: 5, name: 'Gaia World-Tree Crown', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 23, cooldown: 50, summary: 'Blooms an ancient bronze-green tree crown scattering 12 leaves.' },
    ],
  },
  erenea: {
    id: 'erenea',
    code: '22',
    name: 'ERENEA',
    title: 'Sinaunang Kambal-Diwa ng Hangin',
    faction: 'Sinaunang Brilyante · Hangin',
    weapon: 'Zephyr Mistral Scepter',
    specialName: 'Unang Bugso ng Hangin',
    finisherName: 'Stratosphere Rend',
    finisherType: 'decap',
    coinCost: 70000,
    accentHex: '#7dd3fc',
    accentCss: 'text-sky-300',
    maxHp: 250,
    moveSpeed: 5.85,
    attackSpeed: 1.2,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.32,
    description: 'Ancient celestial spirit of the Air Gem weaving winged azure feathers, star-dusted sky mantles, and starlight wind currents.',
    story: 'Born from the first breath Emre blew across the sky of Encantadia, Erenea glides invisibly along high-altitude jetstreams. Wielding her silver mist scepter, the ancient Kambal-diwa of Air strikes with breathless speed and twin tempest cyclones.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Starlight Octahedron', shortLabel: 'PRISM', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Glides a hollow sky-crystal octahedron trailing dual streamers.' },
      { slot: 2, name: 'Sky-Silk Ribbon Sweep', shortLabel: 'RIBBON', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Whips a long sinusoidal banner of luminous celestial silk.' },
      { slot: 3, name: 'Brilyante Sky Stream', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Streams compressed silver wind focused by the Air Gem.' },
      { slot: 4, name: 'Constellation Ring', shortLabel: 'STARS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Orbits six starlight nodes around a tilted celestial ring.' },
      { slot: 5, name: 'Vertical Aurora Curtains', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Unfurls three billowing vertical curtains of shimmering aurora.' },
    ],
  },
  lira: {
    id: 'lira',
    code: '23',
    name: 'LIRA',
    title: "Sang'gre ng Hangin · Anak ni Amihan",
    faction: 'Lireo',
    weapon: 'Lirean Wind Brilyante',
    specialName: 'Awit ng Hangin',
    finisherName: 'Lirean Starlight Severance',
    finisherType: 'decap',
    coinCost: 20000,
    accentHex: '#38bdf8',
    accentCss: 'text-sky-300',
    maxHp: 200,
    moveSpeed: 5.8,
    attackSpeed: 1.22,
    lightDamage: 5,
    heavyDamage: 10,
    specialDamage: 14,
    reach: 2.3,
    description: 'Heir to Lireo clad in sky-blue and silver-gold regalia, channeling joyful rushing wind melodies and razor air blades.',
    story: 'Beloved daughter of Queen Amihan and Ybrahim of Sapiro, raised in the mortal world before returning to claim her Sang’gre destiny. Armed with her mother’s sky-song blessing and bright courage, Lira turns music and wind into hope for all of Lireo.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Sonic Wave Rings', shortLabel: 'SONIC', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Projects three expanding concentric rings of musical wind.' },
      { slot: 2, name: 'Musical Staff Ribbons', shortLabel: 'MELODY', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Weaves twin helical staff ribbons singing across the stage.' },
      { slot: 3, name: 'Amihan Legacy Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 14, cooldown: 15, summary: 'Projects a pure azure-silver beam through the Brilyante ng Hangin.' },
      { slot: 4, name: 'Acoustic Sine Sphere', shortLabel: 'CHORD', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Pulses four intersecting acoustic rings resonating outward.' },
      { slot: 5, name: 'Harmonic Harp Arc', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 21, cooldown: 50, summary: 'Summons a grand celestial harp flashing seven golden beams.' },
    ],
  },
  mira: {
    id: 'mira',
    code: '24',
    name: 'MIRA',
    title: "Sang'gre ng Apoy · Anak ni Pirena",
    faction: 'Hathoria · Lireo',
    weapon: 'Crimson Flame Brilyante',
    specialName: 'Liyab ng Puso',
    finisherName: 'Scarlet Ember Severance',
    finisherType: 'heart',
    coinCost: 20000,
    accentHex: '#ef4444',
    accentCss: 'text-red-400',
    maxHp: 200,
    moveSpeed: 5.65,
    attackSpeed: 1.18,
    lightDamage: 5,
    heavyDamage: 11,
    specialDamage: 15,
    reach: 2.32,
    description: 'Passionate warrior Sang’gre in crimson-red and flame-gold armor wielding twin fiery Hathorian sabers and roaring flame blasts.',
    story: 'Fierce daughter of Pirena who chose compassion and brotherhood with Lira over the bitter hatred she was raised to carry. Wielding Hathorian twin sabers infused with her mother’s crimson flame, Mira burns away tyranny to safeguard Encantadia’s future.',
    canTransform: true,
    abilities: [
      { slot: 1, name: 'Twin Flame Chakrams', shortLabel: 'CHAKRAM', kind: 'wave', cost: 15, damage: 8, cooldown: 5, summary: 'Hurls two counter-spinning saw-toothed scarlet chakrams.' },
      { slot: 2, name: 'Alternating X-Slashes', shortLabel: 'SLASH', kind: 'strike', cost: 20, damage: 11, cooldown: 9, summary: 'Carves four alternating fiery X-slash planes through the foe.' },
      { slot: 3, name: 'Scarlet Brilyante Beam', shortLabel: 'BEAM', kind: 'beam', cost: 25, damage: 15, cooldown: 15, summary: 'Channels a crisp crimson-gold fire beam with gem seal.' },
      { slot: 4, name: 'Fiery Lotus Petals', shortLabel: 'LOTUS', kind: 'outburst', cost: 30, damage: 15, cooldown: 15, summary: 'Unfolds six scorching crimson-gold lotus plates outward.' },
      { slot: 5, name: 'Sunburst Fire Spiral', shortLabel: 'ULT', kind: 'ultimate', cost: 50, damage: 22, cooldown: 50, summary: 'Twists a tall spire of flame crowned by a radiant sunburst halo.' },
    ],
  },
};

export type ElementKind =
  | 'ice'
  | 'earth'
  | 'water'
  | 'air'
  | 'fire'
  | 'prism'
  | 'lunar'
  | 'dark'
  | 'poison'
  | 'divine';

export const ELEMENT_OF_FIGHTER: Record<FighterId, ElementKind> = {
  mitena: 'ice',
  danaya: 'earth',
  alena: 'water',
  amihan: 'air',
  pirena: 'fire',
  minea: 'prism',
  cassiopea: 'lunar',
  gargan: 'dark',
  adhara: 'dark',
  avria: 'dark',
  ether: 'poison',
  emre: 'divine',
  arde: 'fire',
  haliya: 'lunar',
  agua: 'water',
  alipato: 'fire',
  sari_a: 'earth',
  avilan: 'air',
  lavanea: 'fire',
  celebes: 'water',
  harahem: 'earth',
  erenea: 'air',
  lira: 'air',
  mira: 'fire',
};

export interface FighterPowerPalette {
  core: string;
  glow: string;
  rim: string;
  coreNum: number;
  glowNum: number;
  rimNum: number;
  label: string;
}

export const FIGHTER_POWER_COLORS: Record<FighterId, FighterPowerPalette> = {
  mitena: {
    core: '#ffffff',
    glow: '#e0f2fe',
    rim: '#7dd3fc',
    coreNum: 0xffffff,
    glowNum: 0xe0f2fe,
    rimNum: 0x7dd3fc,
    label: 'Snow & Glacier',
  },
  danaya: {
    core: '#ecfccb',
    glow: '#22c55e',
    rim: '#ca8a04',
    coreNum: 0xecfccb,
    glowNum: 0x22c55e,
    rimNum: 0xca8a04,
    label: 'Earth & Flora',
  },
  alena: {
    core: '#f0fdfa',
    glow: '#06b6d4',
    rim: '#0284c7',
    coreNum: 0xf0fdfa,
    glowNum: 0x06b6d4,
    rimNum: 0x0284c7,
    label: 'Ocean Water',
  },
  amihan: {
    core: '#ffffff',
    glow: '#93c5fd',
    rim: '#38bdf8',
    coreNum: 0xffffff,
    glowNum: 0x93c5fd,
    rimNum: 0x38bdf8,
    label: 'Gale Wind',
  },
  pirena: {
    core: '#fffbeb',
    glow: '#ff5a1f',
    rim: '#dc2626',
    coreNum: 0xfffbeb,
    glowNum: 0xff5a1f,
    rimNum: 0xdc2626,
    label: 'Volcanic Fire',
  },
  minea: {
    core: '#fef9c3',
    glow: '#f59e0b',
    rim: '#38bdf8',
    coreNum: 0xfef9c3,
    glowNum: 0xf59e0b,
    rimNum: 0x38bdf8,
    label: 'Four-Gem Prism',
  },
  cassiopea: {
    core: '#f5f3ff',
    glow: '#c4b5fd',
    rim: '#a78bfa',
    coreNum: 0xf5f3ff,
    glowNum: 0xc4b5fd,
    rimNum: 0xa78bfa,
    label: 'Lavender Oracle',
  },
  gargan: {
    core: '#e9d5ff',
    glow: '#7e22ce',
    rim: '#3b0764',
    coreNum: 0xe9d5ff,
    glowNum: 0x7e22ce,
    rimNum: 0x3b0764,
    label: 'Dark Void Smoke',
  },
  adhara: {
    core: '#f3e8ff',
    glow: '#9333ea',
    rim: '#4c1d95',
    coreNum: 0xf3e8ff,
    glowNum: 0x9333ea,
    rimNum: 0x4c1d95,
    label: 'Dark Purple Soul',
  },
  avria: {
    core: '#f3e8ff',
    glow: '#a855f7',
    rim: '#581c87',
    coreNum: 0xf3e8ff,
    glowNum: 0xa855f7,
    rimNum: 0x581c87,
    label: 'Dark Purple Magic',
  },
  ether: {
    core: '#ecfccb',
    glow: '#10b981',
    rim: '#84cc16',
    coreNum: 0xecfccb,
    glowNum: 0x10b981,
    rimNum: 0x84cc16,
    label: 'Serpent Venom',
  },
  emre: {
    core: '#fef9c3',
    glow: '#facc15',
    rim: '#eab308',
    coreNum: 0xfef9c3,
    glowNum: 0xfacc15,
    rimNum: 0xeab308,
    label: 'Divine Gold',
  },
  arde: {
    core: '#fef08a',
    glow: '#f97316',
    rim: '#991b1b',
    coreNum: 0xfef08a,
    glowNum: 0xf97316,
    rimNum: 0x991b1b,
    label: 'Balaak Hellfire',
  },
  haliya: {
    core: '#ffffff',
    glow: '#e2e8f0',
    rim: '#93c5fd',
    coreNum: 0xffffff,
    glowNum: 0xe2e8f0,
    rimNum: 0x93c5fd,
    label: 'Silver Moon',
  },
  agua: {
    core: '#e0f2fe',
    glow: '#0284c7',
    rim: '#38bdf8',
    coreNum: 0xe0f2fe,
    glowNum: 0x0284c7,
    rimNum: 0x38bdf8,
    label: 'Tidal Water',
  },
  alipato: {
    core: '#ffffff',
    glow: '#ff6b00',
    rim: '#ef4444',
    coreNum: 0xffffff,
    glowNum: 0xff6b00,
    rimNum: 0xef4444,
    label: 'Pyre Spark',
  },
  sari_a: {
    core: '#fef3c7',
    glow: '#22c55e',
    rim: '#b45309',
    coreNum: 0xfef3c7,
    glowNum: 0x22c55e,
    rimNum: 0xb45309,
    label: 'Gaia Nature',
  },
  avilan: {
    core: '#f0f9ff',
    glow: '#38bdf8',
    rim: '#0284c7',
    coreNum: 0xf0f9ff,
    glowNum: 0x38bdf8,
    rimNum: 0x0284c7,
    label: 'Azure Sky',
  },
  lavanea: {
    core: '#fef08a',
    glow: '#f97316',
    rim: '#b91c1c',
    coreNum: 0xfef08a,
    glowNum: 0xf97316,
    rimNum: 0xb91c1c,
    label: 'Primordial Flame',
  },
  celebes: {
    core: '#e0f2fe',
    glow: '#0ea5e9',
    rim: '#0369a1',
    coreNum: 0xe0f2fe,
    glowNum: 0x0ea5e9,
    rimNum: 0x0369a1,
    label: 'Ancient Tide',
  },
  harahem: {
    core: '#fef3c7',
    glow: '#22c55e',
    rim: '#78350f',
    coreNum: 0xfef3c7,
    glowNum: 0x22c55e,
    rimNum: 0x78350f,
    label: 'Primeval Earth',
  },
  erenea: {
    core: '#f8fafc',
    glow: '#7dd3fc',
    rim: '#38bdf8',
    coreNum: 0xf8fafc,
    glowNum: 0x7dd3fc,
    rimNum: 0x38bdf8,
    label: 'Mist Zephyr',
  },
  lira: {
    core: '#f0f9ff',
    glow: '#38bdf8',
    rim: '#fbbf24',
    coreNum: 0xf0f9ff,
    glowNum: 0x38bdf8,
    rimNum: 0xfbbf24,
    label: 'Lirean Sky & Gold',
  },
  mira: {
    core: '#fef08a',
    glow: '#ef4444',
    rim: '#f97316',
    coreNum: 0xfef08a,
    glowNum: 0xef4444,
    rimNum: 0xf97316,
    label: 'Crimson Flame',
  },
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const FIGHTER_LIST: FighterProfile[] = [
  FIGHTER_ROSTER.mitena,
  FIGHTER_ROSTER.danaya,
  FIGHTER_ROSTER.alena,
  FIGHTER_ROSTER.amihan,
  FIGHTER_ROSTER.pirena,
  FIGHTER_ROSTER.minea,
  FIGHTER_ROSTER.cassiopea,
  FIGHTER_ROSTER.gargan,
  FIGHTER_ROSTER.adhara,
  FIGHTER_ROSTER.avria,
  FIGHTER_ROSTER.ether,
  FIGHTER_ROSTER.emre,
  FIGHTER_ROSTER.arde,
  FIGHTER_ROSTER.haliya,
  FIGHTER_ROSTER.agua,
  FIGHTER_ROSTER.alipato,
  FIGHTER_ROSTER.sari_a,
  FIGHTER_ROSTER.avilan,
  FIGHTER_ROSTER.lavanea,
  FIGHTER_ROSTER.celebes,
  FIGHTER_ROSTER.harahem,
  FIGHTER_ROSTER.erenea,
  FIGHTER_ROSTER.lira,
  FIGHTER_ROSTER.mira,
];

export type ArenaId =
  | 'lireo'
  | 'devas'
  | 'balaak'
  | 'isla_cassiopea'
  | 'sapiro'
  | 'adamya'
  | 'hathoria'
  | 'mineave';

export type ArenaChoice = ArenaId | 'random';

export interface ArenaConfig {
  id: ArenaId;
  name: string;
  subtitle: string;
  weather: string;
  accentHex: string;
  accentNum: number;
}

export const ARENA_CONFIGS: Record<ArenaId, ArenaConfig> = {
  lireo: {
    id: 'lireo',
    name: 'Lireo',
    subtitle: 'Emerald Elven Palace',
    weather: 'Swirling Gale Leaves, Zephyr Ribbons & Spores',
    accentHex: '#34d399',
    accentNum: 0x34d399,
  },
  devas: {
    id: 'devas',
    name: 'Devas',
    subtitle: 'Celestial Golden Heaven',
    weather: 'Golden Petals, Light Streams & Meteors',
    accentHex: '#facc15',
    accentNum: 0xfacc15,
  },
  balaak: {
    id: 'balaak',
    name: 'Balaak',
    subtitle: 'Infernal Molten Chasm',
    weather: 'Raging Ember Storm, Ash Smoke & Lava Geysers',
    accentHex: '#ef4444',
    accentNum: 0xef4444,
  },
  isla_cassiopea: {
    id: 'isla_cassiopea',
    name: 'Isla ni Cassiopea',
    subtitle: 'Starlit Astral Sanctuary',
    weather: 'Astral Rain, Aurora Ribbons & Shooting Stars',
    accentHex: '#c084fc',
    accentNum: 0xc084fc,
  },
  sapiro: {
    id: 'sapiro',
    name: 'Sapiro',
    subtitle: 'Ancient Highland Citadel',
    weather: 'Highland Leaf Cyclones & Amber Wind',
    accentHex: '#f59e0b',
    accentNum: 0xf59e0b,
  },
  adamya: {
    id: 'adamya',
    name: 'Adamya',
    subtitle: 'Turquoise River Grove',
    weather: 'Squall Rain, Spray Ribbons & Lightning',
    accentHex: '#06b6d4',
    accentNum: 0x06b6d4,
  },
  hathoria: {
    id: 'hathoria',
    name: 'Hathoria',
    subtitle: 'Volcanic Iron Forge',
    weather: 'Volcanic Ember Storm, Spark Streaks & Ash',
    accentHex: '#f97316',
    accentNum: 0xf97316,
  },
  mineave: {
    id: 'mineave',
    name: 'Mine-a-ve',
    subtitle: 'Frozen Glacier Queendom',
    weather: 'Cryo-Blizzard, Ice Needles & Frost Ribbons',
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
  },
};

export const ARENA_LIST: ArenaConfig[] = [
  ARENA_CONFIGS.lireo,
  ARENA_CONFIGS.devas,
  ARENA_CONFIGS.balaak,
  ARENA_CONFIGS.isla_cassiopea,
  ARENA_CONFIGS.sapiro,
  ARENA_CONFIGS.adamya,
  ARENA_CONFIGS.hathoria,
  ARENA_CONFIGS.mineave,
];

export interface FighterMatchStats {
  maxCombo: number;
  parries: number;
  abilitiesUsed: number;
}

export interface FighterHudState {
  id: FighterId;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  revenge: number;
  guardMeter: number;
  guardBroken?: boolean;
  comboCount: number;
  state: FighterActionState;
  canExecute: boolean;
  isStunned: boolean;
  isTransformed: boolean;
  transformCooldown: number;
  abilityCooldowns: [number, number, number, number, number];
  matchStats?: FighterMatchStats;
}

export interface FloatingCallout {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  scale: number;
  opacity: number;
}

export interface BeamClashHudState {
  active: boolean;
  balance: number; // 0..1 (1 = P1 winning, 0 = P2 winning)
  playerTaps: number;
  enemyTaps: number;
  timeLeft: number;
  maxDuration: number;
}

export interface ComboFlashState {
  key: number;
  color: string;
  glowColor: string;
  coreColor: string;
  combo: number;
  intensity: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode?: MatchMode;
  round: number;
  roundTimer: number;
  playerRounds: number;
  enemyRounds: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  matchWinner: 'player' | 'enemy' | null;
  matchOverMenuReady: boolean;
  matchOverCountdown: number;
  player: FighterHudState;
  enemy: FighterHudState;
  playerAlly?: FighterHudState | null;
  enemyAlly?: FighterHudState | null;
  activePlayerSlot?: 'primary' | 'ally';
  callouts: FloatingCallout[];
  finisherReady: boolean;
  arenaId?: ArenaId;
  beamClash?: BeamClashHudState;
  comboFlash?: ComboFlashState | null;
}

export interface VirtualInputState {
  moveX: number;
  moveY: number;
  guardHeld: boolean;
}
