// The sheet: what can be known of a soul from its number alone.
//
// Version 1. Every soul from 1 to 10,000,000,000 has one sheet, and the
// same number always gives the same sheet. Once souls are public this file
// must not change: a later formula gets a new version beside it.
//
// It is plain script, so the page loads it with a script tag and the tools
// in souls-tools/ load the same file. There is one copy of the formula.

const SHEET_VERSION = 1;
const SHEET_NOW = 2026; // "now", for the lives that are not over
const SOULS_IN_CLUSTER = 400000;
const CLUSTER_COUNT = 25000;

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Regions, by geography and not by state, so they hold for any century.
// The letters say what the land allows: c a coast, r a big river, d dry
// country, h hills, u towns big enough to have outer streets, x no railway
// ever built. A year means
// that before it the people there did not live in market towns and border
// posts, and the sheet says so.
const SHEET_REGIONS = [
  ["west Norway", "ch"], ["the Scottish islands", "chx"], ["the west of Ireland", "crh"], ["Brittany", "cu"],
  ["Andalusia", "crdhu"], ["the Po valley", "ru"], ["Bavaria", "rhu"], ["Bohemia", "rhu"],
  ["the Polish plain", "ru"], ["Transylvania", "rhu"], ["the Peloponnese", "chu"], ["the Volga", "ru"],
  ["the Baltic coast", "cu"], ["Anatolia", "rdhu"], ["the Caucasus", "rh"], ["the Nile delta", "cru"],
  ["the Maghreb coast", "cdhu"], ["the highlands of Yemen", "dhux"], ["the Persian plateau", "dhu"], ["Mesopotamia", "rdu"],
  ["the Sahel", "rdx"], ["the Niger bend", "rdu"], ["the Ethiopian highlands", "rhu"], ["the Swahili coast", "cu"],
  ["the Cape", "ch", 1660], ["the Congo river", "r"], ["the Guinea coast", "cru"], ["the Punjab", "ru"],
  ["Bengal", "cru"], ["the Deccan", "rdhu"], ["the Malabar coast", "cru"], ["Sri Lanka", "chu"],
  ["the hills of Nepal", "rhux"], ["Rajasthan", "dhu"], ["Yunnan", "rhu"], ["the Yangtze delta", "cru"],
  ["Sichuan", "rhu"], ["Manchuria", "rhu"], ["the south coast of Korea", "chu"], ["the Sea of Japan coast", "chu"],
  ["Kyushu", "chu"], ["the Mongolian steppe", "d"], ["the Tibetan plateau", "rdhx"], ["the Mekong delta", "cru"],
  ["Java", "crhu"], ["Luzon", "crhu"], ["the Queensland coast", "c", 1860], ["the South Island of New Zealand", "crh", 1850],
  ["Samoa", "cx"], ["the Andes of Peru", "rdhu"], ["the coast of Chile", "cdh", 1560], ["the pampas", "r", 1600],
  ["the Brazilian northeast", "cdu", 1550], ["the Amazon", "rx"], ["the Mexican highlands", "rdhu"], ["Yucatán", "cu"],
  ["Cuba", "chu", 1520], ["the Mississippi delta", "cru", 1720], ["the Great Plains", "rd", 1860], ["Newfoundland", "c", 1600],
  ["the Saint Lawrence", "cru", 1620], ["the Pacific Northwest", "crh", 1850],
];
const SHEET_PLACES = {
  any: ["a market town", "a border town", "a farm a day’s walk from the road"],
  c: ["a ferry town", "a fishing village", "a harbour city", "an island with one road"],
  r: ["a river port", "a town where two rivers meet", "a town at the last bridge"],
  d: ["the edge of a salt flat", "a caravan stop", "a well town"],
  h: ["a hill village", "a mining town", "a valley with one pass"],
  u: ["the outer streets of a great city", "a pilgrim town"],
  // Only for lives that begin late enough for them to exist.
  from1850: ["a railway town"],
  from1850u: ["a factory district", "a suburb at the end of the line"],
  from1930: ["a city of eleven million"],
  // Where and when people lived otherwise.
  before: { any: ["a camp that moves with the seasons", "a winter village"], c: ["a fishing village"], r: ["a village at a river crossing"] },
};
const SHEET_KINDS = ["quiet", "restless", "crowded", "interrupted", "slow", "late to start", "solitary", "loud", "uprooted", "dutiful", "lucky", "hidden", "patient", "hungry", "watchful", "twice begun"];
const SHEET_RETURNS = [
  "things left unsaid until it is too late",
  "leaving before being asked to stay",
  "being right too early",
  "mistaking being needed for being loved",
  "starting over",
  "waiting to be chosen",
  "keeping the peace at any cost",
  "looking after everyone else first",
  "promising more than can be delivered",
  "trusting the wrong person twice",
  "being the one who stays",
  "wanting what a sibling has",
  "pride in front of the people who could help",
  "saying yes to be liked",
  "anger that arrives a day late",
  "running from good luck",
  "guarding a secret past its use",
  "measuring everything against a parent",
  "giving up one day too soon",
  "loving a place more than its people",
];
const SHEET_KIN = ["a brother", "a sister", "a mother", "a father", "a grandmother", "a twin", "a daughter", "a son", "a cousin", "an uncle", "an aunt", "a husband", "a wife", "a first love"];
const SHEET_WORLD = ["a teacher", "a rival", "a foreman", "a business partner", "a landlady", "a priest", "a commanding officer", "a debt collector", "a midwife", "a neighbour", "an apprentice", "a ship’s cook", "a healer", "a moneylender"];
const SHEET_ODD = ["a stranger met once", "a dog", "a friend lost young", "a child not their own", "a namesake", "someone known only by letter", "a ferryman", "a pedlar", "a judge", "a guest who stayed"];
// The same two lists for where and when there were no landladies or judges.
const SHEET_WORLD_BEFORE = ["a teacher", "a rival", "an elder", "a trading partner", "a host", "a singer", "a war leader", "someone owed a debt", "a midwife", "a neighbour", "a learner", "a cook", "a healer", "a trader from the coast"];
const SHEET_ODD_BEFORE = ["a stranger met once", "a dog", "a friend lost young", "a child not their own", "a namesake", "someone known only by name", "a boatman", "a traveller", "an enemy", "a guest who stayed"];
const SHEET_FAMILIES = ["quiet drift", "spiral", "cluster", "collision"];

// Where in a life the nine moments fall, as a share of its length, and
// what each one is. The first six are drawn; the last three are the same
// for everyone, because every life has its difficulty and its end.
const SHEET_BEATS = [0.1, 0.23, 0.33, 0.45, 0.55, 0.68, 0.84, 0.96, 1];
const SHEET_BEAT_KINDS = [
  ["a small joy", "something found", "a first fear", "a first lie", "being carried somewhere"],
  ["awake in the small hours, alone in a way company would not fix", "a door closed on them", "the first wages", "the first time away from home", "a humiliation nobody else remembers"],
  ["a choice", "a departure", "a promise", "an arrival"],
  ["something breaks", "an accident", "a small betrayal", "a loss of footing"],
  ["an ordinary day", "a meal", "work done well", "a journey that goes as planned"],
  ["a death", "a birth", "an illness", "a reunion"],
];

function sheetOf(cluster, index) {
  const r = mulberry32(Math.imul(index, 2654435761) ^ Math.imul(cluster + 1, 40503));
  const pick = (list, u) => list[Math.floor(u * list.length)];
  // The first ten numbers are drawn in this order and no other. The look
  // of a soul's universe hangs on the sixth, eighth, ninth and tenth.
  const d = [];
  for (let k = 0; k < 10; k++) d.push(r());

  // More people have lived lately than long ago.
  const born = 1300 + Math.floor(700 * Math.sqrt(d[0]));
  const span = 34 + Math.floor(r() * 60);
  const living = born + span > SHEET_NOW;
  const years = living ? SHEET_NOW - born : span;

  const [region, land, since] = pick(SHEET_REGIONS, d[1]);
  const before = !!since && born < since;
  let places;
  if (before) {
    places = [...SHEET_PLACES.before.any];
    for (const k of "cr") if (land.includes(k)) places.push(...SHEET_PLACES.before[k]);
  } else {
    places = [...SHEET_PLACES.any];
    for (const k of land) if (k !== "x") places.push(...SHEET_PLACES[k]);
    if (born >= 1850 && !land.includes("x")) places.push(...SHEET_PLACES.from1850);
    if (born >= 1850 && land.includes("u")) places.push(...SHEET_PLACES.from1850u);
    if (born >= 1930 && land.includes("u")) places.push(...SHEET_PLACES.from1930);
  }
  const place = pick(places, r());

  const recurs = [pick(SHEET_KIN, d[4]), pick(before ? SHEET_WORLD_BEFORE : SHEET_WORLD, r()), pick(before ? SHEET_ODD_BEFORE : SHEET_ODD, r())].join(", ");
  const voice = r() < 0.51 ? "a woman" : "a man";
  const beats = SHEET_BEAT_KINDS.map((kinds) => pick(kinds, r()));
  beats.push(
    "the difficulty at its most costly: it takes something that cannot be got back",
    "a chance to do it differently",
    living ? "now: an hour of this week" : "the last moment",
  );
  const ages = SHEET_BEATS.map((share) => Math.max(4, Math.round(share * years)));

  return {
    version: SHEET_VERSION,
    number: cluster * SOULS_IN_CLUSTER + index + 1,
    born,
    years,
    living,
    lived: `${born} to ${living ? "now" : born + span}`,
    where: `${place}, ${region}`,
    kind: pick(SHEET_KINDS, d[2]),
    returns: pick(SHEET_RETURNS, d[3]),
    recurs,
    family: Math.floor(d[5] * 4),
    starSeed: Math.floor(d[7] * 1e9),
    second: Math.floor(d[8] * 8),
    portrait: d[9],
    // Not shown before a soul is unlocked: what its life is written from.
    recipe: { voice, ages, beats },
  };
}
