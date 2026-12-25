// The front page is one long picture: "Alone by Design", a comic of sixteen
// tall pages that join without a gap, with a red cord running through all of
// them. The cord leaves the last page where it enters the first, in the
// middle, so the strip can go round for ever.
//
// The pictures live in public/strip/ and are made by strip-tools/make-pages.py
// from the comic's own pages. Each page is 450 by 1600 in the comic's units.

const BASE = `${import.meta.env.BASE_URL}strip/`;

// The widths every page is saved at, and how wide the strip is drawn.
export const WIDTHS = [675, 900, 1350];
export const SIZES = "(min-width: 36rem) 36rem, 100vw";
export const PAGE_WIDTH = 1350;
export const PAGE_HEIGHT = 4800;

// How long the strip takes to read, as its first page says.
export const MINUTES = 10;

const number = (n) => String(n).padStart(2, "0");

export const pageSrc = (n, width = 900) => `${BASE}p${number(n)}-${width}.webp`;

export const pageSrcSet = (n) =>
  WIDTHS.map((width) => `${pageSrc(n, width)} ${width}w`).join(", ");

// A place on a page that can be pressed, in the comic's units.
const spot = ([x0, y0, x1, y1]) => ({
  left: `${(x0 / 450) * 100}%`,
  top: `${(y0 / 1600) * 100}%`,
  width: `${((x1 - x0) / 450) * 100}%`,
  height: `${((y1 - y0) / 1600) * 100}%`,
});

// Each page's name for the running head, and its words for anyone who cannot
// see the picture.
export const PAGES = [
  {
    title: "Alone by Design",
    alt: "Alone by design, and why that is the point. A small figure sleeps curled up inside a glass sphere, in a night full of other small spheres. A red cord runs from its belly out through the glass and on down the page. One long picture. About ten minutes. Hold on to the red cord. It knows the way.",
  },
  {
    title: "The Pact",
    alt: "The pact. This does not ask you to believe anything. It offers a way of looking. Walk through it like a house you have no intention of buying, and notice what the rooms do to you. How a bad morning lands from in here. How a stranger looks. How the quiet feels after everyone has gone home. One rule. If this ever leaves you kinder to no one and superior to everyone, it is broken. Put it down. That is the pact.",
  },
  {
    title: "The Specification",
    alt: "You have never felt another person’s pain. You watched their face and inferred it. Every consciousness is sealed inside its own experience, with no way to check on any other. The one thing you can never prove, that anyone else is in here with you, is the one thing the whole structure seems built to stop you proving. That’s not a bug. That’s a specification.",
  },
  {
    title: "Grown Sealed",
    alt: "Look at how strong things actually get built. A stem cell: a sealed niche. A seed: the dark of soil. Wine: a sealed vessel. A young company: a protected corner. A child: nine months in the dark. The isolation is not a side effect of the growing. It is the growing. Eight billion single-player games.",
  },
  {
    title: "Three Kinds of Alone",
    alt: "Three kinds of alone. One, not enough connection. This one has a direction for repair. Two, not understood. What arrived is not what you sent. Three, the wall. 3 a.m. After the party. The laughter is still in the walls. Not the absence of anything. The presence of a boundary. The third kind is the one we came for.",
  },
  {
    title: "A Prison, a Womb",
    alt: "The same curled-up figure in the same dark circle, twice. A prison. A womb. They are identical from the inside. Both are dark. Both are confined. The difference is what they are for. A prison contains. A womb develops, and a womb has a term.",
  },
  {
    title: "The Engine",
    alt: "The engine. One shared world for eight billion wills would be a universe-sized committee meeting. Games solved this. Give each player their own copy. Synchronise only what truly has to match. 98 percent is shared: gravity, the periodic table, the coastline of Chile. Yours: call it two percent. The engine renders from the flinch.",
  },
  {
    title: "Echoes",
    alt: "Echoes. In yours, she is the Echo. In hers, you are. An Echo is a rendering of a real consciousness, living in its own sealed world. Not a game character on a loop. A window, not a mirror. You don’t know for certain what the people around you are. Compassion wins in every column. Treat them well anyway.",
  },
  {
    title: "The Director",
    alt: "The Director. Random suffering is just entropy. Calibrated suffering is curriculum. No pause button. No save file to reload. No slider for the difficulty. No memory of how it ends. No shortcut that keeps what you reached for. No certainty that you are free. If a lesson was not absorbed, it comes back wearing a new face. The Director does not get to grade atrocity.",
  },
  {
    title: "The Cascade",
    alt: "The cascade. February 14, 1876. Bell and Gray file for the telephone. Same office. Same day. People say the idea was in the air. What kind of air does that? Breakthroughs are not invented. They are released. Semmelweis washed his hands and saved mothers. They laughed at him. Being early looks exactly like being wrong.",
  },
  {
    title: "What the Dark Produces",
    alt: "What the dark produces. A red sun rises over a dark horizon. Not knowledge. Not power. Depth. Every sealed life builds something that exists nowhere else.",
  },
  {
    title: "The Birth",
    alt: "The birth. Every tradition tells the same story. Once there was oneness. It broke. In the end it becomes one again. Beautiful. Almost right. If the end is the same as the beginning, every grief and every morning was only a scenic route home. It fragmented to become something it could not become while whole.",
  },
  {
    title: "When the Signal Stops",
    alt: "When the signal stops. Three months after she died, you reach for your phone to text her something stupid. A dog in a raincoat. For half a second, the world still has her in it. That half second is grief. Gone in your frame. Present in hers.",
  },
  {
    title: "The Honest Limits",
    alt: "What you’re for. You are not behind. There is no race. A quiet life, fully felt, produces as much as an empire. Possibly more. The honest limits. It cannot be proven. There is no outside to test it from. The picture you already hold has the same limit. It loses arguments. An appendix hands the floor to the traditions the book borrows from. Each of them takes it apart. If the world goes flat: if a glass wall seems to come down between you and the dinner table, and faces start to look like masks, stop reading. Talk to someone you trust, about how you feel, not about the model. It is a real condition with real treatment. This is where the argument stops.",
  },
  {
    title: "Back to 3 a.m.",
    alt: "Back to 3 a.m. The ache has not gone anywhere. It just reads differently. It isn’t evidence of a broken world. It’s the wall of something holding you, while you learn to choose connection because you want it. Your incubator is running. What your unrepeatable life is building is something the whole can’t become without you.",
  },
  {
    title: "The Offer",
    alt: "The book: The Solipsistic Simulation Incubator, by Michael Jonsson. Free to read. Six short chapters. Four essays: Why Consciousness Needs Isolation, The Echo Problem, The Innovation Cascade, The Reunion Hypothesis. One comic: The Debugger, three issues, start with Hold On. A hand points at the moon. The finger pointing at the moon isn’t the moon. Not truth. A more interesting place to think from. You can close this now and nothing is lost. Around again.",
    // The three things the page names can be pressed where they are drawn.
    spots: [
      { to: "book", label: "Read the book", at: spot([14, 22, 436, 350]) },
      { to: "essays", label: "Read the four essays", at: spot([60, 382, 390, 458]) },
      { to: "comic", label: "Read the comic, The Debugger", at: spot([68, 474, 382, 536]) },
    ],
  },
];
