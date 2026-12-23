import { useEffect, useRef, useState } from "react";
import StarfieldBackground from "./components/StarfieldBackground.jsx";
import SunriseToVoid, { StaticStarfield } from "./components/SunriseToVoid.jsx";
import {
  Astrolabe,
  CompassRose,
  ObserverRings,
  SealedWorlds,
} from "./components/Engravings.jsx";
import "./App.css";

import ssiBookCover from "./assets/ssi-book-cover.webp";

// The book is hosted with the site (public/). All of the copy below follows
// the second edition.
const BOOK_URL = `${import.meta.env.BASE_URL}the-solipsistic-simulation-incubator-second-edition.pdf`;
const EPUB_URL = `${import.meta.env.BASE_URL}the-solipsistic-simulation-incubator-second-edition.epub`;
// The whole book as a page in the site's own look.
const READ_URL = `${import.meta.env.BASE_URL}read.html`;
// Ten Billion Souls: the map of every sealed life.
const SOULS_URL = `${import.meta.env.BASE_URL}souls/`;

// The comic, "The Debugger", in two issues, read free on Panel Haus. The pages
// are served from Panel Haus's own media host. p0 is the cover page, and page
// pN opens in the reader at ?p=N+1.
const ISSUES = [
  {
    no: "One",
    name: "Hold On",
    pages: 25,
    url: "https://panel.haus/read/comic/the-debugger-issue-one-hold-on",
    media: "https://media.panel.haus/pub/pub_2c7077160a5b07b0/v1",
    cover:
      "The Debugger, issue one, Hold On: an ape’s hand and a man’s hand around a cup of coffee, the Toronto skyline and a glowing ape face in it",
    blurb:
      "For 847 mornings Marcus has ridden the same streetcar beside his best friend Tay, who has never once taken a sip of the coffee Marcus brings him. Then Marcus asks one question out loud, and the whole city starts to come apart.",
    opening: [
      ["p1", "Toronto, 2019, 3:12 a.m. Twelve people sit in a ring of chairs around a woman at a console"],
      ["p2", "A silver-haired woman in a red jacket tells a nervous man that whatever happens, nobody lets go"],
      ["p3", "The count reaches three, the ring shatters, and he lets go"],
    ],
  },
  {
    no: "Two",
    name: "Let Go",
    pages: 32,
    url: "https://panel.haus/read/comic/the-debugger-issue-two-let-go",
    media: "https://media.panel.haus/pub/pub_daadf7120e4da658/v1",
    cover:
      "The Debugger, issue two, Let Go: an ape’s fist and a man’s fist crush a paper coffee cup between them, lightning running up both arms",
    blurb:
      "The sky is open, Kairos wants his sister back, and Marcus finds out how few of his memories are really his. The second half of the story that began in Hold On.",
    opening: [
      ["p1", "Marcus and the ape, hands clasped in a burst of purple light, argue about the count"],
      ["p2", "The two of them fall over Toronto and land on the roof of a wrecked streetcar"],
      ["p3", "A woman in scrubs stands in a ruined street among glowing figures"],
    ],
  },
];

const SONG_ID = "TpAgK3RIP6c";
const SONG_TITLE = "Ten Billion Worlds and One of Them’s Mine";

// Chapter one, "The Pattern": strong things and what they are grown in.
const PATTERN = [
  ["A stem cell", "a sealed niche"],
  ["A seed", "the dark of soil"],
  ["Wine", "a sealed vessel"],
  ["A young company", "a protected corner"],
  ["A child", "nine months in the dark"],
];

// Chapter one, "Three Kinds of Alone".
const ALONE = [
  [
    "Social",
    "Not enough connection, or the wrong kind. This one has a direction for repair.",
  ],
  [
    "Epistemic",
    "You say it. They nod. You can see that what arrived is not what you sent.",
  ],
  ["The third", "Not the absence of anything. The presence of a boundary."],
];

// Chapter two, "What Gets Shared". The book calls the two percent a sketch,
// not a measurement.
const SHARED = [
  ["The shared library", "authored once, installed everywhere", 98, false],
  ["The layer that answers to you", "call it two percent", 2, true],
];

// Chapter four: what was taken out of the game.
const REMOVED = [
  "No pause button",
  "No save file to reload",
  "No slider to turn the difficulty down",
  "No memory of how it ends",
  "No shortcut that keeps what you reached for",
  "No certainty that you are free",
];

// Chapter five, "What the Model Expects".
const EXPECTED = [
  [
    "1922",
    "Clustering",
    "Ogburn and Thomas list 148 cases of independent, simultaneous discovery. Merton later concludes that multiples are the rule and the lone discovery is the rarity.",
  ],
  [
    "1900",
    "Rediscovery",
    "Mendel publishes the laws of inheritance in 1866 and almost nobody reads him. Three scientists rediscover them within months of each other.",
  ],
  [
    "1847",
    "Premature arrival",
    "Semmelweis shows that washing hands saves new mothers. He has the numbers. He is rejected, and dies before germ theory makes him obviously correct.",
  ],
];

const MULTIPLES = [
  ["Calculus", "Newton and Leibniz", "1660s–80s"],
  ["Oxygen", "Scheele, Priestley, and Lavoisier", "1770s"],
  ["Photography", "Daguerre and Talbot", "1839"],
  ["Natural selection", "Darwin and Wallace", "1858"],
  ["Color photography", "Cros and Ducos du Hauron, the same day", "1869"],
  ["The telephone", "Bell and Gray, the same office, the same day", "1876"],
];

// Chapter six, "What You're For".
const SAYINGS = [
  "Your experience isn’t a side effect of chemistry, and it isn’t an illusion to be seen through. It’s the thing the whole design exists to make.",
  "You are not behind. There is no race.",
  "A quiet life, fully felt, produces as much as an empire. Possibly more.",
  "The design isn’t gentle. It’s precise.",
];

// The afterword and Appendix A.
const LIMITS = [
  [
    "It can’t be proven",
    "Nothing in the book can be tested from inside, and there is no outside to test it from. The picture you already hold has the same limit: one shared world, full of other minds, never once verified. Both fit every fact you will ever gather.",
  ],
  [
    "It loses arguments",
    "An appendix hands the floor to the traditions the book borrows from, and each of them takes it apart. The model survives none of those objections cleanly. One that defeated every challenger would have either solved philosophy or stopped listening.",
  ],
  [
    "If the world goes flat",
    "If a glass wall seems to come down between you and the dinner table, and faces start to look like masks, stop reading. Talk to someone you trust, about how you feel, not about the model. It is a real condition with real treatment.",
  ],
];

// The six chapters of the second edition.
const BOOK_PARTS = [
  [
    "The Specification",
    "Why every consciousness is sealed, and why that is a womb, not a prison",
  ],
  [
    "The Engine",
    "Eight billion sealed realities is the cheap design. It renders from the flinch.",
  ],
  [
    "Echoes",
    "What the people in your reality are, what love is then, and grief",
  ],
  [
    "The Director",
    "Difficulty at your edge, the forgetting, and why you can’t cheat",
  ],
  [
    "The Cascade",
    "Why breakthroughs arrive in batches, and why being early looks like being wrong",
  ],
  [
    "The Birth",
    "Reunion is not a return. It’s something the whole couldn’t become without you.",
  ],
];

const ESSAYS = [
  {
    part: "Part I",
    file: "the-incubator.html",
    title: "The Incubator",
    subtitle: "Why Consciousness Needs Isolation",
    summary:
      "Everyone argues about whether we’re in a simulation. Nobody asks why each consciousness would need its own.",
    length: "~12 min read",
  },
  {
    part: "Part II",
    file: "the-echo-problem.html",
    title: "The Echo Problem",
    subtitle: "Love in a Sovereign Reality",
    summary:
      "If your reality is yours alone, what are the people inside it? And does the answer make love more real—or less?",
    length: "~13 min read",
  },
  {
    part: "Part III",
    file: "the-innovation-cascade.html",
    title: "The Innovation Cascade",
    subtitle: "When the System Is Ready",
    summary:
      "Breakthroughs don’t come from genius. They come from the architecture deciding it’s time. The evidence has been in plain sight for centuries.",
    length: "~14 min read",
  },
  {
    part: "Part IV — Final",
    file: "the-reunion-hypothesis.html",
    title: "The Reunion Hypothesis",
    subtitle: "Why Coming Back Together Creates Something New",
    summary:
      "Every spiritual tradition says you’re returning to the source. What if the source is returning to something it couldn’t become without you?",
    length: "~14 min read",
  },
];

const ROMAN = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

function toRoman(n) {
  let out = "";
  for (const [value, numeral] of ROMAN) {
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  }
  return out;
}

// How far a section has scrolled through the viewport: 0 as its top enters at
// the bottom of the screen, 1 once it has scrolled its full height. Smoothstep
// eased so the transition starts and ends gradually.
function sectionScrollProgress(id) {
  const section = document.getElementById(id);
  if (!section) return 0;
  const rect = section.getBoundingClientRect();
  const raw = Math.max(
    0,
    Math.min(1, (window.innerHeight - rect.top) / rect.height),
  );
  return raw * raw * (3 - 2 * raw);
}

// The fourteen parts. Night, dusk and slate take turns down the page.
const PARTS = [
  "I", "II", "III", "IV", "V", "VI", "VII",
  "VIII", "IX", "X", "XI", "XII", "XIII", "XIV",
];
const toneOf = (numeral) => "abc"[PARTS.indexOf(numeral) % 3] ?? "a";

// A numbered section, drawn as one night panel of the comic. On wide screens
// the part number, title and any figure hang in the left column while the
// caption boxes run down the right.
function Folio({
  id,
  numeral,
  kicker,
  title,
  lede,
  aside,
  layout = "",
  backdrop,
  children,
}) {
  return (
    <section
      id={id}
      className={`folio folio--${toneOf(numeral)} ${layout && `folio--${layout}`}`}
      data-folio={numeral}
      data-title={title}
    >
      {backdrop}
      <div className="folio-grid">
        <div className="folio-side">
          <header className="folio-head">
            <p className="folio-no" aria-hidden="true">
              Part {numeral}
            </p>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2 className="title">{title}</h2>
          </header>
          {lede && <p className="lede">{lede}</p>}
          {aside}
        </div>
        <div className="prose">{children}</div>
      </div>
    </section>
  );
}

function Turn({ onClick, children }) {
  return (
    <button type="button" className="turn" onClick={onClick}>
      <span className="turn-next">Next</span>
      {children}
      <svg viewBox="0 0 10 14" aria-hidden="true">
        <path d="M5 0v12.5M1 8.5l4 4 4-4" />
      </svg>
    </button>
  );
}

// The song. Shows a still until pressed, so nothing loads from YouTube's
// player (and no cookies are set) unless the reader chooses to listen.
function Song() {
  const [playing, setPlaying] = useState(false);

  return (
    <section className="folio folio--center">
      <div className="interlude">
        <p className="kicker">Interlude — a song</p>
        <h2 className="title">{SONG_TITLE}</h2>
        <div className="film">
          {playing ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${SONG_ID}?autoplay=1&rel=0`}
              title={SONG_TITLE}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play the song: ${SONG_TITLE}`}
            >
              <img
                src={`https://i.ytimg.com/vi/${SONG_ID}/maxresdefault.jpg`}
                alt=""
                loading="lazy"
              />
              <span className="film-play">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14l12-7z" />
                </svg>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

// The comic: both issues on the rack, each with its cover and its opening
// pages, then on to Panel Haus for the rest.
function Comic() {
  return (
    <section className="rack">
      <header className="rack-head">
        <p className="kicker">Now reading · a comic in two issues</p>
        <h2 className="title">The Debugger</h2>
        <p className="lede">
          Toronto, 6:47 a.m. Same streetcar, same seat, same friend. Until one
          question gets asked out loud.
        </p>
      </header>

      <div className="rack-issues">
        {ISSUES.map((issue) => (
          <article key={issue.no} className="issue">
            <a className="issue-cover" href={issue.url}>
              <img
                src={`${issue.media}/p0-960.webp`}
                srcSet={`${issue.media}/p0-480.webp 480w, ${issue.media}/p0-960.webp 960w, ${issue.media}/p0-1600.webp 1600w`}
                sizes="(min-width: 56rem) 34rem, 92vw"
                alt={issue.cover}
                width="960"
                height="960"
                loading="lazy"
                decoding="async"
              />
            </a>
            <div className="issue-body">
              <p className="kicker">
                Issue {issue.no} · {issue.pages} pages
              </p>
              <h3>{issue.name}</h3>
              <p className="caption">{issue.blurb}</p>
              <div className="strip">
                {issue.opening.map(([page, alt]) => (
                  <a
                    key={page}
                    href={`${issue.url}?p=${Number(page.slice(1)) + 1}`}
                  >
                    <img
                      src={`${issue.media}/${page}-480.webp`}
                      srcSet={`${issue.media}/${page}-480.webp 480w, ${issue.media}/${page}-960.webp 960w`}
                      sizes="(min-width: 56rem) 11rem, 30vw"
                      alt={alt}
                      width="480"
                      height="480"
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                ))}
              </div>
              <p className="issue-go">
                <a className="press" href={issue.url}>
                  Read issue {issue.no}
                </a>
              </p>
            </div>
          </article>
        ))}
      </div>

      <p className="note">
        Free on Panel Haus · 57 pages in all · start with Hold On
      </p>
    </section>
  );
}

// One full pass of the page. Mounted twice so the scroll never ends.
function MainContent({ loopId = "", revolution = 1, loopSignal = 0 }) {
  const [warps, setWarps] = useState(0);
  const [sunriseProgress, setSunriseProgress] = useState(0);
  const [reverseSunsetProgress, setReverseSunsetProgress] = useState(0);

  // The stars stretch when the device is pressed and each time the loop
  // comes back around.
  const warpSignal = warps + loopSignal;

  useEffect(() => {
    const handleScroll = () => {
      setSunriseProgress(sectionScrollProgress(`sunrise-transition${loopId}`));
      setReverseSunsetProgress(
        sectionScrollProgress(`reverse-sunset-transition${loopId}`),
      );
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loopId]);

  const goTo = (sectionId) => () =>
    document
      .getElementById(`${sectionId}${loopId}`)
      ?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      {warpSignal > 0 && <div key={warpSignal} className="warp-flash" />}

      {/* Title page: the cover of the issue */}
      <header className="titlepage">
        <StarfieldBackground warpSignal={warpSignal} />
        <div className="cover-frame" aria-hidden="true" />

        <div className="running-head" aria-hidden="true">
          <span className="issue-box">
            <b>SSI</b>
            <i>2nd edition</i>
            <em>Free</em>
          </span>
          <span
            className="hud"
            data-key="The page never ends. This counts the laps."
            data-key-at="below"
          >
            Revolution {toRoman(revolution)}
          </span>
        </div>

        <div className="titlepage-inner">
          <p className="titlepage-sub">The Solipsistic Simulation Incubator</p>
          <h1>
            <span className="t-small">Alone by</span>
            <span className="t-not">design</span>
          </h1>
          <p className="titlepage-tag">and why that is the point</p>
          {/* The page is about 2,400 words. */}
          <p className="titlepage-note">
            Fourteen short sections · about ten minutes · just scroll
          </p>
        </div>

        <button
          type="button"
          className="warp"
          onClick={() => setWarps((n) => n + 1)}
          title="Stretch the stars"
          aria-label="Stretch the stars"
          data-key="Press it, and the stars stretch."
          data-key-at="left"
        >
          <Astrolabe />
        </button>
      </header>

      <Comic />

      {/* To the reader */}
      <div className="preface">
        <div className="prose">
          <p className="lede">
            <em>This does not ask you to believe anything.</em>
          </p>
          <p>
            It offers a way of looking, and invites you to spend some time
            inside it. Not to test it. To think inside it for a while, the way
            you might walk through a house you have no intention of buying, and
            notice what the rooms do to you.
          </p>
          <div className="questions">
            <p>How a bad morning lands from in here.</p>
            <p>How a stranger looks.</p>
            <p>How the quiet feels after everyone has gone home.</p>
          </div>
          <p>
            One rule comes with the offer. If this way of looking ever leaves
            you kinder to no one and superior to everyone, it’s broken. Put it
            down.
          </p>
          <p className="rubric">That’s the pact.</p>
        </div>
        <Turn onClick={goTo("specification")}>Here is the design</Turn>
      </div>

      <Folio
        id={`specification${loopId}`}
        numeral="I"
        title="The Specification"
        lede="Why is every consciousness sealed inside its own experience, with no verifiable access to any other?"
      >
        <p className="lede dropcap">
          Simulation theory has spent twenty years circling one question: are we
          in one? The interesting question is not whether. It’s{" "}
          <span className="rubric">why this way</span>.
        </p>
        <p>
          You have never felt another person’s pain. You have watched their face
          and inferred it. The one thing you can never prove, that anyone else
          is in here with you, is also the one thing the whole structure seems
          built to stop you proving.
        </p>

        <div className="statement">
          <p>
            That’s not a bug.{" "}
            <span className="rubric">That’s a specification.</span>
          </p>
        </div>

        <p>
          Look at how strong things actually get built. Each one is grown
          sealed, and the isolation is not incidental to the development. It is
          the development.
        </p>
        <dl className="leaders">
          {PATTERN.map(([thing, vessel]) => (
            <div key={thing}>
              <dt>{thing}</dt>
              <dd>{vessel}</dd>
            </div>
          ))}
        </dl>
        <p>
          Now look at consciousness. The hypothesis is that each one lives
          inside its own sealed reality, an incubator calibrated for its
          development. Not one simulation with many observers.{" "}
          <em>Eight billion single-player games</em>, running in parallel, with
          a synchronization layer good enough to produce the convincing
          experience of a shared world.
        </p>

        <Turn onClick={goTo("alone")}>Three kinds of alone</Turn>
      </Folio>

      <Folio
        id={`alone${loopId}`}
        numeral="II"
        title="Three Kinds of Alone"
        lede="If the design is real, you should be able to feel it. You can. The third kind arrives at 3 a.m. after the party, when everyone has gone home and the laughter is still in the walls."
        layout="wide"
      >
        <div className="triad">
          {ALONE.map(([kind, saying]) => (
            <div key={kind}>
              <h3>{kind}</h3>
              <p>{saying}</p>
            </div>
          ))}
        </div>

        <div className="statement statement--center">
          <p>
            Connection does not quiet the third one. Connection makes it louder.
            The incubator model calls it{" "}
            <span className="rubric">accurate perception</span>.
          </p>
          <p>
            A prison and a womb are identical from the inside. Both are dark.
            Both are confined. The difference is in the function: a prison
            contains, a womb develops, and a womb has a term.
          </p>
        </div>

        <Turn onClick={goTo("engine")}>The engine</Turn>
      </Folio>

      <Folio
        id={`engine${loopId}`}
        numeral="III"
        title="The Engine"
        lede="The isolation that seems cruel is computationally kind."
      >
        <p className="lede">
          The first instinct is to reject the whole idea on cost. Eight billion
          separate realities? Except{" "}
          <span className="rubric">the math runs the other direction</span>.
        </p>
        <p>
          One shared world for eight billion wills would spend almost all of its
          effort on negotiation and almost none on experience. A universe-sized
          committee meeting, not a universe. Game studios hit this wall decades
          ago and found the way around it: give each player their own copy, and
          synchronize only what truly has to match.
        </p>

        <div className="readout">
          {SHARED.map(([layer, gloss, percent, yours]) => (
            <div key={layer} className="measure">
              <div className="measure-head">
                <span>{layer}</span>
                <span>{gloss}</span>
              </div>
              <div className="measure-scale">
                <i
                  className={yours ? "most" : undefined}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          ))}
          <div className="measure-axis" aria-hidden="true">
            <span>nothing</span>
            <span>everything</span>
          </div>
        </div>

        <p>
          Gravity, the periodic table, the coastline of Chile: shared. What
          isn’t shared is a thin layer on top, and that layer is rendered not
          from what you say you believe but from what your body holds. The
          affirmation writes to a screen that isn’t wired to anything.
        </p>
        <p className="rubric">The engine renders from the flinch.</p>

        <Turn onClick={goTo("echoes")}>Echoes</Turn>
      </Folio>

      <Folio
        id={`echoes${loopId}`}
        numeral="IV"
        title="Echoes"
        aside={
          <figure className="plate plate--wide">
            <SealedWorlds />
            <figcaption>
              <b>Fig. I</b>Two sealed realities. In yours, she is the Echo. In
              hers, you are.
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          If every consciousness lives in its own sealed reality, then the
          people in yours need a name. Call them{" "}
          <span className="rubric">Echoes</span>.
        </p>
        <p>
          An Echo is a rendering of another consciousness, synchronized with a
          real one living in its own sealed reality. Neither a hallucination nor
          a game character walking a scripted loop. A window, not a mirror: the
          partner who surprises you is surprising you with something you did not
          generate.
        </p>
        <p className="aside-quote">
          You’ve never loved a person. You’ve loved your experience of a person.
          That isn’t a diminishment. That is all love has ever been, and it was
          always enough.
        </p>
        <div className="statement">
          <p>
            Other people may not be real.{" "}
            <span className="rubric">Treat them well anyway.</span>
          </p>
          <p>
            You don’t know for certain what the people around you are, and
            compassion wins in every column. In their reality, you are the
            Echo. There are no higher souls. Only different ones.
          </p>
        </div>

        <Turn onClick={goTo("director")}>The director</Turn>
      </Folio>

      <Folio
        id={`director${loopId}`}
        numeral="V"
        title="The Director"
        lede="Random suffering is just entropy. Calibrated suffering is curriculum. That holds for a hard year. It does not hold at every scale."
      >
        <p className="lede">
          In 2008 a zombie game shipped with a hidden piece of software that
          watched its players and kept the challenge at the edge of what they
          could take. Now look at your own life as if{" "}
          <span className="rubric">something like that</span> were running it.
        </p>
        <p>
          The same conflict shows up wearing a new face. The boss who can’t be
          pleased becomes the partner who can’t be pleased. Read as design, the
          lesson wasn’t absorbed, so it respawned. And notice what was taken
          out:
        </p>

        <ol className="struck">
          {REMOVED.map((item) => (
            <li key={item}>
              <b>No</b>
              {item.slice(2)}
            </li>
          ))}
        </ol>

        <div className="statement">
          <p>
            The Director does not get to{" "}
            <span className="rubric">grade atrocity</span>.
          </p>
          <p>
            It describes how difficulty might be distributed. It says nothing
            about why suffering exists at all, and “your soul chose this” should
            never be said to anyone who is hurting. The book leaves the hole
            visible and does not paint over it.
          </p>
        </div>

        <Turn onClick={goTo("cascade")}>The cascade</Turn>
      </Folio>

      <Folio
        id={`cascade${loopId}`}
        numeral="VI"
        title="The Cascade"
        lede="On February 14, 1876, Bell and Gray filed for the telephone at the same office on the same day. People say the idea was in the air. What kind of air does that?"
        layout="wide"
      >
        <div className="entries">
          {EXPECTED.map(([year, heading, description]) => (
            <article key={heading}>
              <p className="kicker">{year}</p>
              <h3>{heading}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>

        <table className="ledger">
          <caption className="kicker">Independent and simultaneous</caption>
          <tbody>
            {MULTIPLES.map(([discovery, discoverers, date]) => (
              <tr key={discovery}>
                <td>{discovery}</td>
                <td>{discoverers}</td>
                <td>{date}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="statement statement--center">
          <p>
            Breakthroughs aren’t invented.{" "}
            <span className="rubric">They are released.</span>
          </p>
          <p>
            The signal is system-level. The antenna is yours. And being early
            looks exactly like being wrong.
          </p>
        </div>

        <Turn onClick={goTo("sunrise-transition")}>What the dark produces</Turn>
      </Folio>

      {/* Sunrise transition: the horizon bends open onto the void */}
      <section
        id={`sunrise-transition${loopId}`}
        className="relative overflow-hidden z-20 bg-ground"
        style={{ height: "300vh" }}
      >
        <SunriseToVoid scrollProgress={sunriseProgress} />

        <div className="absolute inset-0 flex items-center justify-center z-30 text-center px-6">
          <div>
            <h2
              className="title transition-opacity duration-1000"
              style={{
                opacity: sunriseProgress > 0.3 && sunriseProgress < 0.7 ? 1 : 0,
                textShadow: "0 0 24px rgba(255, 248, 234, 0.7)",
              }}
            >
              What the Dark Produces
            </h2>
            <p
              className="lede mt-4 italic transition-opacity duration-1000"
              style={{
                opacity: sunriseProgress > 0.5 && sunriseProgress < 0.8 ? 1 : 0,
                textShadow: "0 0 12px rgba(255, 248, 234, 0.5)",
              }}
            >
              Not knowledge. Not power. Depth.
            </p>
          </div>
        </div>
      </section>

      <Folio
        id={`the-birth${loopId}`}
        numeral="VII"
        title="The Birth"
        layout="still"
        backdrop={sunriseProgress > 0.5 && <StaticStarfield />}
        aside={
          <figure className="plate">
            <ObserverRings />
            <figcaption>
              <b>Fig. II</b>Every sealed life on its own orbit. What each one
              builds exists nowhere else.
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          Every mystical tradition tells the same story. Once there was
          oneness. It broke into pieces, the pieces forgot what they were, and
          at the end they become one again, exactly as they were at the start.
        </p>
        <p>
          It’s a beautiful story. It’s almost right. If the end of cosmic
          history is the same state as its beginning, then the whole process
          produced nothing: every grief, every discovery, every morning, a
          scenic route that arrives exactly where staying home would have left
          you.
        </p>
        <p>
          No developing system works that way. Adults don’t grow back into
          infants. What a sealed life builds is <em>depth</em>, the irreducible
          quality of having lived something, and it is stored as what the
          consciousness became. Becoming has no undo.
        </p>
        <div className="statement">
          <p>
            The whole didn’t fragment to remember itself.{" "}
            <span className="rubric">
              It fragmented to become something it couldn’t become while whole.
            </span>
          </p>
          <p>
            Reunion isn’t waking up from a dream. It’s the dreamer opening its
            eyes and finding the dream has changed its body.
          </p>
        </div>
      </Folio>

      <Folio
        numeral="VIII"
        title="When the Signal Stops"
        lede="Some things in the simulation hurt exactly as much as they would if none of this were true."
      >
        <p className="lede dropcap">
          Three months after she died, you reach for your phone to text her
          about something stupid. A dog in a raincoat. Your thumb is already
          moving before the rest of you catches up, and for half a second the
          world still has her in it.
        </p>
        <p>
          That half-second is grief: a system that built itself around a
          presence and hasn’t finished taking itself apart. “Move on” is advice
          written by someone who doesn’t understand the machine.
        </p>
        <p>
          The book holds its consolation back for three chapters, because
          comfort that arrives too fast is only anesthetic. When it comes, it
          is this.
        </p>
        <div className="statement">
          <p>
            Gone in your frame.{" "}
            <span className="rubric">Present in hers.</span>
          </p>
          <p>
            Whatever she built in herself is irreversible. It doesn’t go dark
            with the slot in your reality. This doesn’t fix the grief. It was
            never supposed to.
          </p>
        </div>
      </Folio>

      <Folio numeral="IX" title="What You’re For" layout="center">
        <div className="sayings">
          {SAYINGS.map((saying) => (
            <p key={saying}>{saying}</p>
          ))}
        </div>
      </Folio>

      <Folio
        numeral="X"
        title="The Honest Limits"
        aside={
          <figure className="plate">
            <CompassRose />
            <figcaption>
              <b>Fig. III</b>Where it would lose. Objections from the
              traditions the book borrows from, all aimed at one centre.
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          The chapters argue. This is where the argument stops.
        </p>
        {LIMITS.map(([heading, text]) => (
          <div key={heading} className="limit">
            <h3 className="kicker">{heading}</h3>
            <p>{text}</p>
          </div>
        ))}
      </Folio>

      {/* Reverse sunset transition: the same horizon, upside-down */}
      <section
        id={`reverse-sunset-transition${loopId}`}
        className="relative overflow-hidden z-20 bg-ground"
        style={{ height: "300vh" }}
      >
        <SunriseToVoid scrollProgress={reverseSunsetProgress} reverse={true} />

        {reverseSunsetProgress > 0.3 && (
          <div className="absolute inset-0 pointer-events-none z-0">
            <StaticStarfield
              opacity={Math.min(1, (reverseSunsetProgress - 0.3) / 0.4)}
            />
          </div>
        )}
      </section>

      {/* The last page of the book, as a letter */}
      <section
        className="folio folio--b"
        data-folio="XI"
        data-title="Back to 3 a.m."
      >
        <div className="paper letter">
          <p className="folio-no" aria-hidden="true">
            Part XI
          </p>
          <h2 className="title">Back to 3 a.m.</h2>
          <div className="prose mt-8">
            <p>
              The ache hasn’t gone anywhere, and it won’t. But it doesn’t read
              the way it used to. It isn’t evidence of a broken world. It’s the
              wall of something holding you while you learn to choose connection
              because you want it, not because you’d fall apart without it.
            </p>
            <p>
              Whether any of this is true can’t be known from in here. Time
              spent thinking inside it tends to leave a person more present,
              less afraid, and kinder to whoever is across the table. That’s
              either evidence or it’s placebo, and either way it’s a better way
              to spend the time.
            </p>
            <p>
              Your incubator is running. Your Echoes carry real patterns from
              real people. And whatever your sealed, unrepeatable life is
              building, it’s something the whole can’t become without you.
            </p>
          </div>
          <p className="signed">— from the last pages of the book</p>
        </div>
      </section>

      <Song />

      <Folio
        numeral="XII"
        title="The Book"
        aside={
          <a className="cover" href={READ_URL}>
            <img
              src={ssiBookCover}
              alt="Cover of The Solipsistic Simulation Incubator, second edition, by Michael Jonsson"
            />
            <span className="burst" aria-hidden="true">
              Free!
            </span>
            <span className="kicker">Read it online →</span>
          </a>
        }
      >
        <p className="lede">
          The whole idea in six short chapters. Rebuilt from the ground up:
          shorter, sharper, and honest about where it stops.
        </p>
        <div>
          <p className="kicker">Second Edition</p>
          <h3 className="title" style={{ fontSize: "2.1rem" }}>
            The Solipsistic Simulation Incubator
          </h3>
        </div>
        <p>
          Every consciousness sealed in its own reality, not as a prison but as
          an incubator. A book about loneliness, love, grief and difficulty, and
          what the isolation might be building. It doesn’t ask you to believe
          anything. It asks you to think inside it for a while and notice what
          it does to you.
        </p>
        <ol className="numbered">
          {BOOK_PARTS.map(([heading, description]) => (
            <li key={heading}>
              <span>
                {heading}
                <span className="block text-dim">{description}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="pt-4">
          <a className="press" href={READ_URL}>
            Read the book
          </a>
        </p>
        <p className="note">
          Free · about an hour to read ·{" "}
          <a
            className="underline"
            href={BOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            PDF
          </a>{" "}
          (64 pages) ·{" "}
          <a className="underline" href={EPUB_URL}>
            EPUB
          </a>{" "}
          for Apple Books, Kobo and Kindle
        </p>
      </Folio>

      <Folio
        numeral="XIII"
        kicker="The Incubator Series"
        title="Go Deeper"
        lede="Four essays on isolation, the people inside your reality, and what it might all be building toward. No theory to believe—just lenses to look through."
        layout="wide"
      >
        <nav className="contents">
          {ESSAYS.map((essay) => (
            <a key={essay.file} href={`${import.meta.env.BASE_URL}${essay.file}`}>
              <span className="kicker">{essay.part}</span>
              <div>
                <h3>{essay.title}</h3>
                <p>{essay.subtitle}</p>
                <p>{essay.summary}</p>
              </div>
              <span className="kicker">{essay.length}</span>
            </a>
          ))}
        </nav>
      </Folio>

      <Folio
        numeral="XIV"
        title="The Offer"
        layout="center threshold"
        backdrop={<Astrolabe className="threshold-device" />}
      >
        <p className="lede">That was always the offer.</p>
        <p>Not truth. A more interesting place to think from.</p>
        <p>
          You can close this tab and nothing is lost. Both pictures fit every
          fact you will ever gather, so there is nothing to settle here, and no
          reason to try. There is only the question of which one is more
          interesting to live in, and what each one does to the person living
          in it.
        </p>
        <p className="py-4">
          <a className="press" href={READ_URL}>
            Read the book
          </a>
        </p>
        <p className="note">
          Or go and look at them:{" "}
          <a className="underline" href={SOULS_URL}>
            Ten Billion Souls
          </a>
          , every sealed life as a point of light. The first few can be opened
          and read.
        </p>
        <p className="lede">
          <em>
            The finger pointing at the moon isn’t the moon, and the moon doesn’t
            need the finger.
          </em>
        </p>
      </Folio>

      {/* Dark space after the final content - the loop resets here */}
      <div className="cycle">
        <div>
          <Astrolabe />
          <p className="note">Around again…</p>
        </div>
      </div>

      <footer className="colophon">
        <p>
          “Alone means something else entirely when the isolation is an
          incubator, and the seal has an expiration date.”
        </p>
        <p className="kicker">
          The Solipsistic Simulation Incubator · Michael Jonsson
        </p>
      </footer>
    </>
  );
}

const READING_SPEED = 230; // words a minute

// A running head pinned to the top once the reader leaves the title page:
// which of the fourteen sections they are in, roughly how many minutes are
// left, and a gilt rule that fills as they go. Ticks on the rule mark where
// each section begins. It reads only the first copy of the page, and hides
// again past the last section so the loop back to the start stays clean.
function RunningHead({ loopRef }) {
  const [head, setHead] = useState(null);

  useEffect(() => {
    let words = [];

    const update = () => {
      const root = loopRef.current;
      if (!root) return;
      const folios = [...root.querySelectorAll("[data-folio]")];
      if (folios.length === 0) return;
      if (words.length !== folios.length) {
        words = folios.map(
          (el) => el.innerText.split(/\s+/).filter(Boolean).length,
        );
      }

      const y = window.scrollY;
      const vh = window.innerHeight;
      const tops = folios.map((el) => el.getBoundingClientRect().top + y);
      const last = folios[folios.length - 1];
      const end = tops[tops.length - 1] + last.offsetHeight - vh;
      const progress = Math.max(0, Math.min(1, y / end));

      if (y < vh * 0.6 || y > end + vh * 0.5) {
        setHead((h) => (h && h.shown ? { ...h, shown: false } : h));
        return;
      }

      // The section whose top has passed the middle of the screen.
      let index = 0;
      tops.forEach((top, i) => {
        if (top - y < vh * 0.5) index = i;
      });
      const current = folios[index];
      const through = Math.max(
        0,
        Math.min(1, (y + vh * 0.5 - tops[index]) / current.offsetHeight),
      );
      const remaining =
        words[index] * (1 - through) +
        words.slice(index + 1).reduce((sum, n) => sum + n, 0);

      setHead({
        shown: true,
        numeral: current.dataset.folio,
        title: current.dataset.title,
        minutes: Math.round(remaining / READING_SPEED),
        progress,
        ticks: tops.map((top) =>
          Math.max(0, Math.min(1, (top - vh * 0.5) / end)),
        ),
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [loopRef]);

  return (
    <div
      className={`folio-head-bar ${head?.shown ? "is-shown" : ""}`}
      aria-hidden="true"
    >
      {head && (
        <>
          <div
            className="folio-head-bar-text"
            data-key="Where you are, and the minutes left."
          >
            <span>
              <b>{head.numeral}</b>
              <span className="folio-head-bar-title">{head.title}</span>
            </span>
            <span>
              {head.minutes < 1
                ? "nearly there"
                : `about ${head.minutes} min left`}
            </span>
          </div>
          <div className="folio-head-bar-rule">
            {head.ticks.map((tick, i) => (
              <i key={i} style={{ left: `${tick * 100}%` }} />
            ))}
            <span style={{ width: `${head.progress * 100}%` }} />
          </div>
        </>
      )}
    </div>
  );
}

// Phones and touch devices use slightly earlier thresholds for the loop.
const isMobileDevice = () =>
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  ) ||
  window.innerWidth <= 768 ||
  "ontouchstart" in window;

// Infinite scroll wrapper
function App() {
  const loopRef = useRef(null);
  const [showDuplicate, setShowDuplicate] = useState(false);
  const [revolution, setRevolution] = useState(1);

  useEffect(() => {
    const handleScroll = () => {
      const loopHeight = loopRef.current?.offsetHeight ?? 0;
      if (loopHeight === 0) return;

      const mobile = isMobileDevice();
      const progress = window.scrollY / loopHeight;

      // Mount a second copy of the content ahead of the reader so the page
      // never visibly ends, then jump back to the top from the dark zone at
      // the end of the first copy. Each jump begins a new revolution, which
      // the title page answers with a warp.
      setShowDuplicate(progress > (mobile ? 0.6 : 0.7));
      if (progress >= (mobile ? 0.95 : 0.97)) {
        window.scrollTo({ top: 0, behavior: "instant" });
        setRevolution((n) => n + 1);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* The key: what is what on this page and on the site. It is drawn
          by public/key.js, and opens by itself on a first visit. */}
      <button
        type="button"
        className="key-open"
        data-key-open
        data-key-window
        aria-label="What is what on this site"
        title="What is what"
      >
        ?
      </button>
      <RunningHead loopRef={loopRef} />
      <div ref={loopRef}>
        <MainContent revolution={revolution} loopSignal={revolution - 1} />
      </div>
      {showDuplicate && (
        <MainContent loopId="-∞" revolution={revolution + 1} />
      )}
    </div>
  );
}

export default App;
