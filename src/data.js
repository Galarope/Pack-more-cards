// Everything that can be pulled, bought or earned.

export const RARITIES = [
  { id: 'common',     name: 'Common',     color: '#a9adb0', ink: '#1b1d1f', weight: 600,  value: 2 },
  { id: 'uncommon',   name: 'Uncommon',   color: '#6fb56a', ink: '#0c2410', weight: 262,  value: 5 },
  { id: 'rare',       name: 'Rare',       color: '#4f9be0', ink: '#04182c', weight: 102,  value: 13 },
  { id: 'epic',       name: 'Epic',       color: '#b072e6', ink: '#1c0830', weight: 28,   value: 36 },
  { id: 'legendary',  name: 'Legendary',  color: '#f0ab3c', ink: '#2e1a00', weight: 7,    value: 120 },
  { id: 'mythic',     name: 'Mythic',     color: '#ea4a45', ink: '#2c0404', weight: 1.5,  value: 450 },
  { id: 'divine',     name: 'Divine',     color: '#fbeecb', ink: '#3a2f18', weight: 0.2, value: 1200 },
  { id: 'impossible', name: 'Impossible', color: '#0f0d14', ink: '#ffffff', weight: 0.025, value: 4000 },
];

// "tier" is the rarity whose reveal ceremony a finish earns on its own.
export const FINISHES = [
  { id: 'matte',  name: 'Matte',      chance: 0,       mult: 1,   tier: 0, color: '#d9cfbd' },
  { id: 'foil',   name: 'Foil',       chance: 1 / 8,   mult: 2,   tier: 1, color: '#8fe3ff' },
  { id: 'prism',  name: 'Prism',      chance: 1 / 36,  mult: 4,   tier: 3, color: '#ff9df0' },
  { id: 'gold',   name: 'Solid Gold', chance: 1 / 140, mult: 9,   tier: 4, color: '#ffd35c' },
  { id: 'nega',   name: 'Negative',   chance: 1 / 500, mult: 20,  tier: 5, color: '#5affd0' },
  { id: 'cosmic', name: 'Cosmic',     chance: 1 / 2000, mult: 50, tier: 6, color: '#9d7bff' },
];

export const TIERS = [
  { id: 'paper', name: 'Paper',  cost: 0,     luck: 1,   shine: 1,   cards: 5, floor: 1, level: 1,  note: 'Free, forever. Last card is Uncommon or better.' },
  { id: 'foil',  name: 'Foil',   cost: 200,   luck: 2.2, shine: 1.6, cards: 6, floor: 2, level: 2,  note: 'One guaranteed Rare or better.' },
  { id: 'gold',  name: 'Gold',   cost: 2500,  luck: 4, shine: 2.6, cards: 6, floor: 3, level: 6,  note: 'One guaranteed Epic or better.' },
  { id: 'prism', name: 'Prism',  cost: 25000, luck: 7,   shine: 5,   cards: 7, floor: 4, level: 11,  note: 'One guaranteed Legendary or better. Finishes are five times likelier.' },
  { id: 'void',  name: 'Void',   cost: 200000, luck: 14,  shine: 9,   cards: 8, floor: 5, level: 16, note: 'One guaranteed Mythic or better.' },
];

export const COUNTS = [7, 5, 4, 3, 2, 1, 1, 1]; // cards per rarity in every set

// deep: ground colour, lit: accent, both picked from the set's main painting. land: paintings, the first is also the backdrop.
// mote: what drifts in front of the backdrop.
const set = (o, list) => ({
  ...o,
  cards: list.trim().split('\n').map((l, n) => {
    const [cn, type, art, flavor] = l.trim().split('|');
    let rarity = 0, acc = 0;
    for (let r = 0; r < COUNTS.length; r++) { acc += COUNTS[r]; if (n < acc) { rarity = r; break; } }
    return { id: `${o.id}-${n + 1}`, set: o.id, n: n + 1, name: cn, type, art, flavor, rarity };
  }),
});

export const SETS = [
  set({ id: 'grn', name: 'Greenwood', tag: 'The old forest, and what lives under it', level: 1, deep: '#16241b', lit: '#cbdc86', mote: { color: '#e8f59a', vy: 0.12, size: 0.55 },
    land: ['Fond_Foret_04', 'Fond_grotte_02', 'Ombremonde_-_Triweekly_003_01', 'Ombremonde_-_Landscape_X_730', 'Fond_champ_04'] }, `
    Stumpling|Plant|Forest Sprout|Sit on it once and it follows you home.
    Redcap|Fungus|Forest Shroomy|The first thing every forager is told to leave alone.
    Leaf Grub|Insect|Insects Caterpillar B|Eats an oak in a week. Apologises to the next one.
    Reed Darter|Insect|Insects Dragonfly|Anglers follow it to find still water.
    Burrow Hare|Beast|Mountain Bunny|Digs nine exits and always uses the tenth.
    Lime Frog|Beast|Toxic Frog C|Harmless to hold. Wash your hands anyway.
    Mossbun|Spirit|Forest Mobun|Sleeps in hats left on branches.
    Fern Spider|Insect|Forest Green Spider|Its webs smell faintly of cut grass.
    Plum Scarab|Insect|Insects Scarab|Collectors have paid for one in land.
    Bark Moth|Insect|Forest Mothy|Lands on tree trunks and is never seen again.
    Orchard Tortoise|Beast|Earth Turtle|The apples on its back are ripe every September.
    Snapvine|Plant|Toxic Carnivorous Plant C|Three heads, one stomach, constant arguments.
    Bamboo Monk|Beast|Forest Panda|Has won every fight it stayed awake for.
    Hedge Giant|Golem|Forest Golem|Once trimmed into a swan. It has not forgiven anyone.
    Lantern Peacock|Beast|Mountain Peacock|Each tail feather lights a different path.
    Leaf Duchess|Insect|Forest Catermoth|Halfway between two shapes and pleased with both.
    Bluebell Archer|Dryad|Dryads Archer|Her arrows sprout where they miss.
    Grove Lion|Beast|Earth Lion|Its mane flowers in spring. Nobody has said a word about it.
    Prism Drake|Dragon|Forest Fairy Dragon Xinbal|No bigger than a horse and far better dressed.
    The Greenblade|Dryad|Boss Dryad Yggdrasil|She was planted on a battlefield.
    Old Tellia|Titan|Elemental Titan Tellia|Villages have been built on her while she thought.
    Mirewater Hydra|Dragon|Dragons Hydra|Hunters bring five swords and wish they had brought six.
    The Floating Orchard|Spirit|Elemental Goddess Forest Flora|It lands once a century, wherever it is needed.
    Rukkha, Who Carries|Titan|Boss Continental Turtle Rukkha|What you call the forest is the garden on its back.`),

  set({ id: 'fir', name: 'Cinderfall', tag: 'Autumn that never went out', level: 1, deep: '#2b130c', lit: '#ffb866', mote: { color: '#ff9a3d', vy: 0.55, size: 0.5 },
    land: ['Ombremonde_-_Triweekly_007_01', 'Ombremonde_-_Triweekly_010_02', 'Ombremonde_-_Landscape_22_02', 'Ombremonde_-_Triweekly_017_01', 'Ombremonde_-_Triweekly_016_01'] }, `
    Warm Rock|Mineral|Fire Pumice Rock|Good for soup. Bad for pockets.
    Coal Adder|Beast|Fire Snake|Curls up in hearths and passes for a log.
    Little Cone|Mineral|Fire Minivolcano|Erupts about as often as you would expect of a toddler.
    Stray Spark|Spirit|Fire Wisp|Every great fire remembers being this one.
    Furnace Ant|Insect|Insects Fire Ant|A nest of them will heat a house.
    Pumice Lamb|Beast|Fire Pumice Sheep|Shorn with a chisel twice a year.
    Ruby Slime|Slime|Slime Firei|Tastes of cinnamon, according to one very brave man.
    Hearth Newt|Beast|Fire Salamander|Bakers leave a gap in the oven for it.
    Kiln Turtle|Beast|Fire Turtle|Potters rent it by the day.
    Ash Vulture|Beast|Fire Vulture|Circles a wildfire the way others circle a carcass.
    Ember Spider|Insect|Special Spiders Fire Spider|Spins wire, not silk.
    Boil Toad|Beast|FIre Toad|Its croak rattles windows two streets away.
    Bonfire Lion|Beast|Fire Lion|Sleeps all summer because it finds it chilly.
    Basalt Hulk|Golem|Fire Volcanic Golem|Cools down in winter and forgets what it was angry about.
    Tinder Ape|Beast|Megapack II Flame Monkey|Stole fire from nobody. It was always his.
    Wildfire Wolf|Beast|Corrupted Fire Wolf|Outruns the wind that feeds it.
    Flare Imp|Spirit|Fire Elemental  Imp|Laughs in a crackle. Leaves in a pop.
    The Lamplighter|Spirit|Fire Volcanic Maiden|She lit the first street and still checks on it.
    Scarlet Wyvern|Dragon|Dragon Wyvern Red|Insurance will not cover it by name.
    Ifrit of the Dunes|Spirit|Summon Ifrit|Grants wishes at a very high temperature.
    Magma Drake|Dragon|Megapack II Rocktail Demolisher|Swims in the mountain the way otters swim in a river.
    Ignis, the First Forge|Titan|Titan Fire Ignis|Every blade in the world is a copy of a copy of his.
    Morning Garuda|Spirit|Garuda Garunix|When it opens its wings, roosters start on time.
    Ilnoct, Last Ember|Titan|Boss Darkness Titan Ilnoct|He is what will still be burning when the stars are not.`),

  set({ id: 'sea', name: 'Drowned Coast', tag: 'Low tide shows you too much', level: 3, deep: '#0b2831', lit: '#8fe3d4', mote: { color: '#bff5ee', vy: 0.3, size: 0.4 },
    land: ['Ombremonde_-_Triweekly_044_01', 'Ombremonde_-_Triweekly_012_01', 'Ombremonde_-_Landscape_004_final', 'Ombremonde_-_Triweekly_019_00', 'Ombremonde_-_Triweekly_027_01'] }, `
    Tide Crab|Beast|Sea Crab|Walks sideways to avoid questions.
    Lemon Fish|Beast|Sea Fish A|Swims flat against the light and vanishes.
    Harbour Gull|Beast|Sea Beach Seagull|Knows the ferry timetable. Knows your sandwich.
    Rust Hermit|Beast|Sea Beach Hermit Crab|Has moved house eleven times this year.
    Brine Slime|Slime|Slime Wateri|Mostly sea. Slightly opinion.
    Pier Urchin|Beast|Sea Beach Urchin|You will find it with your foot.
    Coral Horse|Beast|Sea Horse|Holds on to one weed and calls it a career.
    Rose Jelly|Beast|Sea Jellyfish|Divers say it hums before a storm.
    Bait Toad|Beast|Sea Lickitoad|Its tongue is longer than most boats.
    Violet Turtle|Beast|Sea Turtle|Was already old when the lighthouse went up.
    Customs Pelican|Beast|Sea Beach Pelican|Inspects everything. Returns some of it.
    Reef Piranha|Beast|Sea Piranos|The teeth came first and grew a fish.
    Ink Octopus|Beast|Sea Octopus|Can open any jar and has opinions on what is inside.
    Grey Shark|Beast|Sea Shark|Politely circles twice.
    Cobalt Lobster|Beast|Sea Beach War Lobster A|Fishermen cut the net rather than haul it up.
    Shell Lurker|Beast|Sea Lurker|Looks exactly like a rock until the rock looks back.
    Glow Kraken|Beast|Megapack II Electroctopus|Ships steer by it once, and only once.
    Abismos|Merfolk|Sea Abismos|Guards a door at the bottom that nobody has asked to open.
    King Karkinos|Beast|Boss Crab King Karkinos|The crown grew out of the shell on its own.
    Ribbon Leviathan|Dragon|Dragons Sea Dragon|The head was seen in March. The tail passed in May.
    Urmica|Beast|Boss Sea Calamity Urmica|She does not sink ships. She surfaces, and they were there.
    Aquos, Wave That Stands|Titan|Elemental Titan Aquos|The tide goes out because he breathes in.
    The Water Bearer|Zodiac|Zodiac Aquarius|Every rain you have stood in was poured by hand.
    The Two Who Circle|Zodiac|Zodiac Creatures Pisces|One of them is the sea. The other is its reflection.`),

  set({ id: 'ice', name: 'Long Winter', tag: 'Year nine hundred of the snow', level: 6, deep: '#1b2333', lit: '#c3dcf5', mote: { color: '#ffffff', vy: -0.5, size: 0.42 },
    land: ['Ombremonde_-_Triweekly_013_02', 'Ombremonde_-_Triweekly_016_01', 'Ombremonde_-_Biweekly_001_02', 'Ombremonde_-_Triweekly_012_01'] }, `
    Grumpy Snowball|Spirit|Ice Snowball|Thrown once. Never got over it.
    Frost Eel|Beast|Ice Snake|Slips under doors to be near the stove.
    Icicle|Mineral|Ice Spike|It was waiting for you to look up.
    Scarf Penguin|Beast|Xmas Penguin|The scarf was a gift. It is wanted for the hat.
    Top Hat Snowman|Spirit|Ice Snowman|Moves only between two and four in the morning.
    Midnight Slime|Slime|Slime Icei|Keeps fish fresh for a month.
    Rime Wisp|Spirit|Ice Whisp|Draws the ferns on your window.
    Glass Bat|Beast|Ice Cave Bat|You hear it as a wineglass, far off.
    Glacier Turtle|Beast|Ice Turtle|Travels one valley per ice age.
    Wool Goat|Beast|Mountain Goat|One of them clothes a family of six.
    Cosy Bear|Beast|Xmas Bear|Hibernates with a book.
    Sleet Hawk|Beast|Ice Avian|Drops from cloud to hare in one second.
    Snowdrift Yeti|Beast|Ice Yeti|Not lost. You are lost.
    White Wolf|Beast|Mountain Winter Wolf|Its tracks lead towards you and stop.
    Berg Golem|Golem|Ice Golem|Nine tenths of it is below the snow.
    Frozen Ox|Beast|Ice Bull|Ploughs the lake every January.
    Crystal Lion|Beast|Ice Lion|When it roars, windows answer.
    Blizzard Ape|Beast|Megapack II Frost Gorilla|Wears the storm as a coat.
    Needle Mantis|Insect|Corrupted Ice Mantis|Folds itself into a snowflake and waits.
    The Geode Beast|Golem|Crystal Golem|Miners found it by hitting it.
    Shiva of the Pass|Spirit|Summon Shiva|She lets one traveller through each year. She picks.
    Demeres, White Silence|Titan|Titan Ice Demeres|The avalanche was only his cloak.
    Nine-Tailed Dawn|Spirit|Boss Feral Kitsune|One tail for every winter it has ended.
    Yukia Asleep|Spirit|Elemental Goddess Ice Yukia|Speak softly. Spring starts when she turns over.`),

  set({ id: 'brs', name: 'Brass Court', tag: 'Wound every morning at six', level: 10, deep: '#272420', lit: '#ecc987', mote: { color: '#ffe0a0', vy: 0.08, size: 0.4 },
    land: ['Ombremonde_-_Triweekly_043_00', 'Ombremonde_-_Landscape_014', 'Ombremonde_-_Triweekly_026_00', 'Ombremonde_-_Triweekly_017_01', 'Fond_village_04'] }, `
    Tick|Clockwork|Clockwork Mini A|The small half of a famous pair.
    Pocket Snail|Clockwork|Clockwork Slime|Four minutes slow and proud of it.
    Tock|Clockwork|Clockwork Mini B|The other half. They do not speak.
    Pawn|Chessman|Objects wPawnA|Has only ever been told to go forward.
    Loose Pages|Construct|Library Book Swarm|Overdue since before the library was built.
    Parade Cannon|Machine|Machines Cannon|Fires confetti on weekdays.
    Rook|Chessman|Objects wTower|Took the corner on purpose.
    Watch Spider|Clockwork|Clockwork Spider|Repairs itself at noon and at midnight.
    Mail Zeppelin|Machine|Machines Zeppellin|Your letter is on it. It is over the sea.
    Knight|Chessman|Objects wHorse|Never once arrived in a straight line.
    Copper Kite|Clockwork|Clockwork Aerial|Delivers the time to villages without a clock.
    Palace Tank|Machine|Machines Fantasy Tank A|Polished daily. Fired never.
    Bell Guard|Clockwork|Clockwork Knight C|Stands at the gate and strikes the hour on intruders.
    The Thinking Skull|Clockwork|Clockwork Skull|It has been composing one sentence for sixty years.
    Iron Matron|Clockwork|Clockwork Iron Maiden|Opens only from the inside.
    Royal Airship|Machine|Machines Airship|Nobody has found where it lands.
    Mainspring Wyrm|Clockwork|Clockwork Abomination|Wind it too far and it winds you.
    Boiler Knight|Clockwork|Clockwork Juggernaut|Runs on coal, spite and regular oiling.
    The Collector|Clockwork|Clockwork Reaper|Comes for clocks that lie.
    Juggernaut Dragon|Clockwork|Clockwork Dragon Juggernaut|Eleven thousand parts and one screw left over.
    The Brass Queen|Clockwork|Clockwork Queen|She had the king made to match the throne.
    The Clockwork King|Clockwork|Clockwork King|He asked for a heart. They gave him a better one.
    Khronos|Titan|Boss Khronos|It is always looking at the exact moment you are in.
    The Broken Hourglass|Elemental|Secondary Elementals Time Elemental|The sand is still falling. It has nowhere to land.`),

  set({ id: 'nox', name: 'Hollow Night', tag: 'Bring a lamp and leave it on', level: 15, deep: '#1d1430', lit: '#e3aef2', mote: { color: '#d8a8ff', vy: 0.1, size: 0.5 },
    land: ['Ombremonde_-_Triweekly_002_04', 'Ombremonde_-_Landscape_005', 'Ombremonde_-_Landscape_23_03', 'Ombremonde_-_Triweekly_006_01'] }, `
    Attic Bat|Beast|Halloween Bat|Hangs over the bed of whoever snores.
    Porch Pumpkin|Plant|Halloween Pumpkin|Carved last October. Still smiling.
    Crypt Slime|Undead|Undead Slime|Somebody was in there. Somebody still is.
    Bedsheet|Undead|Ghost Ghostus|The oldest trick, done sincerely.
    Night Turnip|Plant|Forest Darkluff|Pull it up and it blinks.
    Thirteenth Cat|Beast|Halloween Black Cat|Crosses your path, then waits for you to catch up.
    Bone Hare|Undead|Skeleton Hare|Still faster than the hound that caught it.
    Bird Skull|Undead|Gazers Skull|It flies without wings because nobody told it.
    Broom Pupil|Witch|Halloween Witch|Failed landing. Passed everything else.
    Bone Archer|Undead|Skeleton Archer|Has not needed to hold his breath in centuries.
    Honest Chest|Mimic|Mimic|There really is treasure inside. That is the worst part.
    Roof Gargoyle|Beast|Gargoyle Grifos|The cathedral lists it as masonry.
    Stitched Man|Undead|Halloween Stein Monster|Both hands belonged to pianists.
    Moon Runner|Beast|Werewolf Rigel|Paints its fence white, for company.
    Candle Shade|Undead|Ghost Knight Galpha|Burns for people who were never buried.
    The Patient One|Undead|Darkness Reaper|He is early. He will wait.
    Grave Hound|Undead|Undead Wolf|Loyal to the one it was buried with.
    Ossuary Dragon|Undead|Skeleton Dragon|The museum lost it on a Thursday, through the roof.
    The Pumpkin Coach|Construct|Halloween Pumpkin Chariot|Midnight is when it starts working.
    The Lich King|Undead|Boss Lich King|He outlived his kingdom, then its language.
    Nihilo|Undead|Boss Reaper Nihilo|The scythe is the light. He is only holding it.
    Three-Throated Night|Dragon|Dragon Triple Head Darkness|Each head believes it is the one asleep.
    The Only Lamp|Dragon|Light Dragon|It came down once to see why it was so dark here.
    The Astral Lich|Undead|Boss Astral Lich|He traded his shadow for the space between two stars.`),
];

export const CARDS = SETS.flatMap(s => s.cards);
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const SET_BY_ID = Object.fromEntries(SETS.map(s => [s.id, s]));

export const UPGRADES = [
  { id: 'luck',  name: 'Lucky hand', max: 25, base: 120,  grow: 1.55, text: l => `Pack luck +${l * 3}%`, next: '+3% luck in every pack' },
  { id: 'shine', name: 'Better printer',    max: 25, base: 150,  grow: 1.53, text: l => `Finish chance +${l * 8}%`, next: '+8% chance of Foil, Prism, Gold and stranger' },
  { id: 'fat',   name: 'Thicker packs',      max: 5,  base: 900,  grow: 5.5,  text: l => `+${l} card${l === 1 ? '' : 's'} per pack`, next: '+1 card in every pack' },
  { id: 'glint', name: 'Shard trader',    max: 20, base: 200,  grow: 1.6,  text: l => `Shards earned +${l * 5}%`, next: '+5% shards from every card' },
  { id: 'heat',  name: 'Quick heat',      max: 5,  base: 500,  grow: 2.8,  text: l => `Every ${10 - l}th pack is one grade better`, next: 'The better pack comes one pack sooner' },
  { id: 'god',   name: 'God packs',  max: 8,  base: 2000, grow: 2.9,  text: l => `God pack odds x${(1 + l * 0.5).toFixed(1)}`, next: '+50% god pack odds. Every card Epic or better' },
  { id: 'bulk',  name: 'Both hands',   max: 3,  base: 2500, grow: 6,    text: l => l ? `Open ${[1, 3, 5, 10][l]} at once` : 'Open 1 at once', next: 'Open more packs in a single tear (3, 5, then 10)' },
];
export const BULK = [1, 3, 5, 10];

// Rewards are packs of a tier, dropped into the stash.
export const GOALS = [
  { id: 'rip1',   name: 'First tear',        text: 'Open 1 pack',            stat: 'packs',  need: 1,     tier: 1, n: 1 },
  { id: 'rip25',  name: 'Warming up',           text: 'Open 25 packs',          stat: 'packs',  need: 25,    tier: 1, n: 2 },
  { id: 'rip100', name: 'Paper cuts',           text: 'Open 100 packs',         stat: 'packs',  need: 100,   tier: 2, n: 1 },
  { id: 'rip500', name: 'One more',             text: 'Open 500 packs',         stat: 'packs',  need: 500,   tier: 3, n: 1 },
  { id: 'rip2k',  name: 'No, really, one more', text: 'Open 2,000 packs',       stat: 'packs',  need: 2000,  tier: 4, n: 2 },
  { id: 'col20',  name: 'Shoebox',              text: 'Find 20 cards',         stat: 'found',  need: 20,    tier: 1, n: 1 },
  { id: 'col60',  name: 'Second shoebox',       text: 'Find 60 cards',         stat: 'found',  need: 60,    tier: 2, n: 1 },
  { id: 'col110', name: 'Serious shelving',     text: 'Find 110 cards',        stat: 'found',  need: 110,   tier: 3, n: 1 },
  { id: 'col144', name: 'The whole drawer',     text: 'Find all 144 cards',    stat: 'found',  need: 144,   tier: 4, n: 3 },
  { id: 'fin100', name: 'Oooh, shiny',          text: 'Collect 100 finishes',  stat: 'prints', need: 100,   tier: 2, n: 1 },
  { id: 'fin300', name: 'Magpie',               text: 'Collect 300 finishes',  stat: 'prints', need: 300,   tier: 3, n: 2 },
  { id: 'fin600', name: 'Nest of mirrors',      text: 'Collect 600 finishes',  stat: 'prints', need: 600,   tier: 4, n: 3 },
  { id: 'leg1',   name: 'Heart rate up',        text: 'Pull a Legendary',      stat: 'r4',     need: 1,     tier: 1, n: 2 },
  { id: 'myt1',   name: 'Tell a friend',        text: 'Pull a Mythic',         stat: 'r5',     need: 1,     tier: 2, n: 1 },
  { id: 'div1',   name: 'Tell a stranger',      text: 'Pull a Divine',         stat: 'r6',     need: 1,     tier: 3, n: 1 },
  { id: 'imp1',   name: 'Nobody believes you',  text: 'Pull an Impossible',    stat: 'r7',     need: 1,     tier: 4, n: 1 },
  { id: 'gold1',  name: 'Bite it to check',     text: 'Pull a Solid Gold',     stat: 'f3',     need: 1,     tier: 2, n: 1 },
  { id: 'nega1',  name: 'Wrong side of light',  text: 'Pull a Negative',       stat: 'f4',     need: 1,     tier: 3, n: 1 },
  { id: 'cos1',   name: 'Bigger on the inside', text: 'Pull a Cosmic',         stat: 'f5',     need: 1,     tier: 4, n: 1 },
  { id: 'god1',   name: 'The light was gold',   text: 'Open a god pack',       stat: 'gods',   need: 1,     tier: 3, n: 1 },
];

export const SET_MILESTONES = [ // share of a set found -> reward
  { at: 8,  tier: 1, n: 1 }, { at: 14, tier: 1, n: 3 }, { at: 20, tier: 2, n: 1 }, { at: 24, tier: 3, n: 1 },
];
