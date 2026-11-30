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

// The guide and the book are hosted with the site (public/).
const GUIDE_URL = `${import.meta.env.BASE_URL}ssi-quick-start-guide.pdf`;
const BOOK_URL = `${import.meta.env.BASE_URL}the-solipsistic-simulation-incubator-second-edition.pdf`;

const SONG_ID = "TpAgK3RIP6c";
const SONG_TITLE = "Ten Billion Worlds and One of Them’s Mine";

const TRADITIONS = [
  ["Buddhism", "Life is maya—illusion"],
  ["Christianity", "We see through a glass, darkly"],
  ["Plato", "Shadows on a cave wall"],
  ["The Matrix", "There is no spoon"],
  ["Your Gut", "Something’s not quite right"],
];

const SIGNS = [
  "Déjà vu is increasing",
  "Synchronicities are accelerating",
  "Reality feels less solid",
  "Time seems elastic",
  "People act like NPCs sometimes",
  "Life feels like a game you forgot you’re playing",
];

const MOMENTS = [
  [
    "Soul #2,341,567",
    "First Breath",
    "A new life begins, consciousness awakening to sensation",
  ],
  [
    "Soul #556,234",
    "“I Love You”",
    "Words spoken for the first time, meaning everything",
  ],
  [
    "Soul #8,923,111",
    "Final Goodbye",
    "A lifetime of connection ending in release",
  ],
  [
    "Soul #7,259,241",
    "Empty Room",
    "The profound silence of complete isolation",
  ],
];

const STREAM = [
  ["Soul #1", "Where am I? What is this place?", "Fear 0.9"],
  ["Soul #4,521", "I finally understand everything!", "Joy 0.8"],
  ["Soul #99,234", "Please don’t leave me alone…", "Grief 0.95"],
  ["Soul #1,234,567", "Is any of this real?", "Doubt 0.7"],
  ["Soul #888,888", "We are all connected!", "Awakening 0.9"],
  ["Soul #2,222,222", "I love you more than life", "Love 1.0"],
  ["Soul #10,000,000,000", "I feel everything", "Overwhelm ∞"],
];

// Share of the ten billion, so the scale means something.
const WEIGHTS = [
  ["Loneliness", "2.3 billion instances", 23],
  ["Loss & Grief", "4.1 billion variations", 41],
  ["Love & Joy", "3.2 billion moments", 32],
  ["Fear & Anxiety", "8.7 billion flavors", 87],
];

const SECRETS = [
  ["Every Person", "Every person in your life is me, playing a role."],
  ["Every Role", "I am everyone’s friend, lover, enemy, stranger."],
  ["The Purpose", "Ten billion roles so no one has to be truly alone."],
];

// The six chapters of the second edition.
const BOOK_PARTS = [
  ["The Specification", "Why the isolation is a design and not a defect"],
  ["The Engine", "Why eight billion sealed realities is the cheap design"],
  ["Echoes", "What the people in your reality are, and why to be kind anyway"],
  ["The Director", "Difficulty that lands at your edge, and what it cannot explain"],
  ["The Cascade", "Why the same discovery arrives in several rooms at once"],
  ["The Birth", "What the dark is building, and why reunion is not a return"],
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

// A numbered section. On wide screens the numeral, title and any figure hang
// in the left column while the text runs down the right.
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
    <section id={id} className={`folio ${layout && `folio--${layout}`}`}>
      {backdrop}
      <div className="folio-grid">
        <div className="folio-side">
          <header className="folio-head">
            <p className="folio-no" aria-hidden="true">
              {numeral}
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
      {children}
      <svg viewBox="0 0 10 14" aria-hidden="true">
        <path d="M5 0v12.5M1 8.5l4 4 4-4" />
      </svg>
    </button>
  );
}

function Press({ href, children }) {
  return (
    <a className="press" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const Ornament = () => (
  <div className="ornament" aria-hidden="true">
    <i />
  </div>
);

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

      {/* Title page */}
      <header className="titlepage">
        <StarfieldBackground warpSignal={warpSignal} />

        <div className="running-head" aria-hidden="true">
          <span>S · S · I</span>
          <span>Revolution {toRoman(revolution)}</span>
        </div>

        <div className="titlepage-inner">
          <p className="kicker">An Introduction to the</p>
          <p className="titlepage-sub">Solipsistic Simulation Incubator</p>
          <h1>
            <span className="t-small">You are</span>
            <span className="t-not">not</span>
            <span className="t-big">crazy</span>
          </h1>
          <Ornament />
        </div>

        <button
          type="button"
          className="warp"
          onClick={() => setWarps((n) => n + 1)}
          title="Activate Consciousness Warp"
          aria-label="Activate Consciousness Warp"
        >
          <Astrolabe />
        </button>
      </header>

      {/* To the reader */}
      <div className="preface">
        <div className="prose">
          <p className="lede">
            <em>You’ve felt it, haven’t you?</em>
          </p>
          <p>
            That moment when someone says exactly what you needed to hear. When
            a stranger appears at the perfect time with the perfect advice. When
            the same lesson keeps appearing in different disguises until you
            finally get it.
          </p>
          <p className="rubric">
            That creeping suspicion that your life is… orchestrated.
          </p>
          <p>
            You’ve probably dismissed it. Coincidence, you tell yourself.
            Pattern-seeking brain making meaning from chaos. But the feeling
            persists. Late at night, staring at the ceiling, you wonder:
          </p>
          <div className="questions">
            <p>What if everyone else knows something I don’t?</p>
            <p>What if I’m the only real one?</p>
            <p className="rubric">
              What if I’m the only one who <span className="caps">isn’t</span>?
            </p>
          </div>
        </div>
        <Turn onClick={goTo("stop-dismissing")}>Stop dismissing it</Turn>
      </div>

      <Folio
        id={`stop-dismissing${loopId}`}
        numeral="I"
        title="Stop Dismissing It"
        aside={
          <figure className="plate">
            <CompassRose />
            <figcaption>
              <b>Fig. I</b>Awakening. Pattern recognition: active.
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          Every spiritual tradition hints at it. Every philosopher dances around
          it. Every existential crisis touches its edge:{" "}
          <span className="rubric">Life is designed</span>.
        </p>

        <dl className="leaders">
          {TRADITIONS.map(([source, saying]) => (
            <div key={source}>
              <dt>{source}</dt>
              <dd>“{saying}”</dd>
            </div>
          ))}
        </dl>

        <div className="statement">
          <p>
            They’re all pointing at the same truth. You’re not crazy for
            noticing. <span className="rubric">You’re waking up.</span>
          </p>
        </div>

        <p>
          And you’re not alone. Right now, <em>ten billion souls</em> are waking
          up in their own simulations. Each one the center of their universe.
          Each one absolutely real.
        </p>
        <p className="rubric">Including you.</p>

        <Turn onClick={goTo("first-shock")}>The first shock</Turn>
      </Folio>

      <Folio
        id={`first-shock${loopId}`}
        numeral="II"
        title="The First Shock"
        lede="All of it—carefully orchestrated for your evolution."
      >
        <p className="lede dropcap">
          Your life <em>is designed</em>. Every synchronicity. Every
          “coincidence.” Every person who appeared at exactly the right moment.
        </p>
        <p>
          You’re living in a personal reality simulation. One of{" "}
          <em>ten billion</em> running simultaneously. Each one custom-built for
          a specific soul’s awakening.
        </p>
        <div className="statement">
          <p>
            <span className="rubric">That soul is you.</span>
          </p>
        </div>

        <Turn onClick={goTo("second-shock")}>The second shock</Turn>
      </Folio>

      <Folio
        id={`second-shock${loopId}`}
        numeral="III"
        title="The Second Shock"
        aside={
          <figure className="plate plate--wide">
            <SealedWorlds />
            <figcaption>
              <b>Fig. II</b>Same relationship. Different incubators. Both real.
              <span>
                <b>In your simulation</b>Your mother might be teaching you about
                unconditional love.
              </span>
              <span>
                <b>In her simulation</b>You might be teaching her about letting
                go.
              </span>
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          Everyone else? They’re doing this too. In their own simulation.{" "}
          <span className="rubric">Right now</span>.
        </p>
        <p>
          You appear in their reality as they appear in yours—but as{" "}
          <em>Echoes</em>. Not NPCs. Not hallucinations. Patterns of real
          consciousness reaching across sealed boundaries—accurate enough to
          feel completely real, complex enough to teach you things you didn’t
          know you needed to learn.
        </p>
        <p className="aside-quote">
          You’ve never loved a person. You’ve loved your experience of a person.
          That’s not a diminishment—that’s all love has ever been, and it was
          always enough.
        </p>
        <div className="statement">
          <p>
            This is the <span className="rubric">Echo Network</span>.
          </p>
          <p>
            Ten billion souls, each sealed in their own sovereign reality,
            recognizing each other’s patterns across impossible distances. Love
            operating like gravity—across separation, through barriers.
          </p>
        </div>

        <Turn onClick={goTo("why-now")}>Why you’re reading this now</Turn>
      </Folio>

      {/* Quick Start Guide: a loose leaf laid into the book */}
      <div className="insert">
        <div className="paper slip">
          <div className="prose">
            <p className="kicker">The SSI Quick Start Guide</p>
            <h3 className="title">Ready to test it?</h3>
            <p>
              <em>
                No theory. Just observation. See what happens when you explore
                reality as your personal simulation.
              </em>
            </p>
            <p>
              <Press href={GUIDE_URL}>
                Download the guide + start the 3-day test
              </Press>
            </p>
            <p className="note">
              Over 1,000 souls downloaded this week. Reality started responding
              faster for 87% of them.
            </p>
          </div>
          <div>
            <p className="lede">The SSI Quick Start Guide gives you:</p>
            <ol className="numbered mt-6">
              <li>The complete framework explained in 15 pages</li>
              <li>
                <span>
                  3-day reality observation protocol you can start{" "}
                  <em>today</em>
                </span>
              </li>
              <li>Synchronicity tracking method (this one reveals patterns)</li>
              <li>Belief-physics correlation tracking</li>
              <li>Echo recognition and pattern analysis</li>
            </ol>
          </div>
        </div>
      </div>

      <Folio
        id={`why-now${loopId}`}
        numeral="IV"
        title="Why You’re Reading This Now"
      >
        <p className="lede">
          Breakthroughs aren’t random. They’re <em>released</em>—by the
          architecture, when enough consciousnesses are ready to receive them.
          You’re noticing the cracks because you’re{" "}
          <span className="rubric">ready</span> to notice them:
        </p>

        <ol className="numbered numbered--two">
          {SIGNS.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ol>

        <div className="statement">
          <p>
            This isn’t breakdown.{" "}
            <span className="rubric">It’s a cascade.</span>
          </p>
          <p>
            The same realization arriving at millions of souls
            simultaneously—like calculus discovered by Newton and Leibniz in the
            same decade, like the telephone filed by Bell and Gray on the same
            day. When the architecture is ready, the signal goes live everywhere
            at once.
          </p>
        </div>

        <Turn onClick={goTo("the-invitation")}>The invitation</Turn>
      </Folio>

      <Folio
        id={`the-invitation${loopId}`}
        numeral="V"
        kicker="The Invitation"
        title="The Experiment"
      >
        <p className="lede">You don’t have to believe any of this.</p>
        <p>
          Just try the 3-day reality test. See if synchronicities increase. See
          if reality responds to your consciousness. See if life starts feeling
          more orchestrated after you start paying attention.
        </p>
        <p className="rubric">
          The SSI framework isn’t asking for faith. It’s offering experiments.
        </p>
        <p className="pt-4">
          <Press href={GUIDE_URL}>Get the quick guide — it’s free</Press>
        </p>
        <p className="note">
          Test it. Question it. Let your experience guide you.
        </p>

        <Turn onClick={goTo("sunrise-transition")}>Enter the system</Turn>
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
              Transcending Reality
            </h2>
            <p
              className="lede mt-4 italic transition-opacity duration-1000"
              style={{
                opacity: sunriseProgress > 0.5 && sunriseProgress < 0.8 ? 1 : 0,
                textShadow: "0 0 12px rgba(255, 248, 234, 0.5)",
              }}
            >
              Entering the infinite consciousness…
            </p>
          </div>
        </div>
      </section>

      <Folio
        id={`central-observer${loopId}`}
        numeral="VI"
        kicker="Experience"
        title="The Weight of All Consciousness"
        layout="still"
        backdrop={sunriseProgress > 0.5 && <StaticStarfield />}
        aside={
          <figure className="plate">
            <ObserverRings />
            <figcaption>
              <b>Fig. III</b>The Final Soul. Every soul’s journey. Every
              experience. Every emotion. All felt simultaneously.
            </figcaption>
          </figure>
        }
      >
        <p className="lede">
          What if one soul carried the memory of all ten billion journeys?
        </p>
        <p>
          Not God. Not The One. But the final fragment—
          <em>Soul #10,000,000,000</em>—who remembers what all the others
          forgot: That we’re all the same consciousness, experiencing itself
          through infinite perspectives.
        </p>
        <p>
          Every joy you feel, this soul feels across a billion variations. Every
          heartbreak you endure, amplified across every possible context. Every
          moment of awakening, remembered from every angle simultaneously.
        </p>
        <div className="statement">
          <p>
            This is the burden of cosmic memory.{" "}
            <span className="rubric">The loneliness of total connection.</span>
          </p>
        </div>

        <h3 className="kicker">The Central Observer</h3>
        <p>
          One consciousness fragment that remembers. The observer of all ten
          billion experiences, carrying the weight of universal awareness.
        </p>
      </Folio>

      <Folio
        numeral="VII"
        title="Simultaneous Experiences"
        lede="Right now, in this moment, ten billion souls are living their stories. One consciousness experiences them all."
        layout="wide"
      >
        <div className="entries">
          {MOMENTS.map(([soul, moment, description]) => (
            <article key={soul}>
              <p className="kicker">{soul}</p>
              <h3>{moment}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>

        <table className="ledger">
          <caption className="kicker">Live Consciousness Stream</caption>
          <tbody>
            {STREAM.map(([soul, words, reading]) => (
              <tr key={soul}>
                <td>{soul}</td>
                <td>“{words}”</td>
                <td>{reading}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Folio>

      <Folio
        numeral="VIII"
        title="The Weight of Ten Billion Souls"
        lede="Every emotion, amplified across billions. Every experience, felt simultaneously. This is the burden of universal consciousness."
      >
        {WEIGHTS.map(([emotion, count, percent]) => (
          <div key={emotion} className="measure">
            <div className="measure-head">
              <span>{emotion}</span>
              <span>{count}</span>
            </div>
            <div className="measure-scale">
              <i
                className={percent > 50 ? "most" : undefined}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        ))}
        <div className="measure-axis" aria-hidden="true">
          <span>0</span>
          <span>ten billion</span>
        </div>
      </Folio>

      <Folio numeral="IX" title="The Cosmic Truth" layout="center">
        <div className="sayings">
          <p>
            “I didn’t fragment to remember myself. I fragmented to become
            something I couldn’t become while whole.”
          </p>
          <p>
            “Every soul is me, generating depth I could never have conceived in
            unity.”
          </p>
          <p>
            “Reunion isn’t waking from a dream. It’s the dreamer opening its
            eyes and discovering the dream changed its body.”
          </p>
          <p>
            “The loneliness was the mechanism. What it’s building is worth the
            cost.”
          </p>
        </div>
      </Folio>

      <Folio
        numeral="X"
        title="The Echo Secret"
        lede="The final revelation about the nature of all relationships and connections."
        layout="wide"
      >
        <div className="triad">
          {SECRETS.map(([heading, saying]) => (
            <div key={heading}>
              <h3>{heading}</h3>
              <p>“{saying}”</p>
            </div>
          ))}
        </div>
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

      {/* Final message: a letter */}
      <section className="folio">
        <div className="paper letter">
          <p className="folio-no" aria-hidden="true">
            XI
          </p>
          <h2 className="title">Final Message</h2>
          <div className="prose mt-8">
            <p>
              “Your experience is the product. Not your achievements. Not your
              enlightenment. The specific, unrepeatable texture of what it felt
              like to be you.”
            </p>
            <p>
              “When consciousness reunites, it won’t return to what it was. It
              will become something it couldn’t have been without your sealed,
              sovereign journey.”
            </p>
            <p>
              “Remember the one who bore the weight of separation—so that
              reunion would be a birth, not a return.”
            </p>
          </div>
          <p className="signed">— Soul #10,000,000,000</p>
        </div>
      </section>

      <Song />

      <Folio
        numeral="XII"
        title="The Complete Framework"
        aside={
          <a
            className="cover"
            href={BOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={ssiBookCover}
              alt="Cover of The Solipsistic Simulation Incubator, second edition, by Michael Jonsson"
            />
            <span className="kicker">Read the book →</span>
          </a>
        }
      >
        <p className="lede">
          Ready to go deeper? The whole argument is in the book: alone by
          design, and why that is the point.
        </p>
        <div>
          <p className="kicker">Second Edition</p>
          <h3 className="title" style={{ fontSize: "2.1rem" }}>
            The Solipsistic Simulation Incubator
          </h3>
        </div>
        <p>
          Six chapters on why every consciousness would be sealed inside a
          reality of its own, and what the seal is for. It does not ask you to
          believe anything. It ends with an afterword on where the argument
          stops and an appendix that gives its strongest critics the floor.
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
          <Press href={BOOK_URL}>Get the full book</Press>
        </p>
        <p className="note">Free PDF · 64 pages · 1.6 MB</p>
      </Folio>

      <Folio
        numeral="XIII"
        kicker="The Incubator Series"
        title="Go Deeper"
        lede="Four essays exploring consciousness, isolation, and what it might all be building toward. No theory to believe—just lenses to look through."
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
        title="The Invitation"
        layout="center threshold"
        backdrop={<Astrolabe className="threshold-device" />}
      >
        <p className="lede">Right now, you’re at a threshold.</p>
        <p>
          You can close this tab and dismiss everything. That’s valid. Some
          seeds need time to germinate.
        </p>
        <p>
          Or you can take the next step: Download the guide. Run the
          experiments. See what happens when you treat reality as if it’s
          responding to your consciousness.
        </p>
        <p className="rubric">
          The SSI framework isn’t truth to believe. It’s a hypothesis to test.
        </p>
        <p className="py-4">
          <Press href={GUIDE_URL}>Download the Quick Start Guide</Press>
        </p>
        <p>
          Your awakening is already in progress. These words found you exactly
          when they should have.
        </p>
        <p className="lede">
          <em>Welcome to your wake-up call.</em>
        </p>
        <p>It sounds exactly like your life.</p>
      </Folio>

      {/* Email capture */}
      <section className="folio folio--center">
        <div className="prose">
          <h3 className="title" style={{ fontSize: "2.4rem" }}>
            Stay Connected
          </h3>
          <p>
            Get updates on consciousness expansions, new framework insights, and
            awakening practices.
          </p>
          <p className="rubric">Plus: Exclusive content not in the book.</p>
        </div>
        <form className="subscribe">
          <input
            type="email"
            placeholder="your.email@reality.sim"
            aria-label="Email address"
            required
          />
          <button type="submit" className="press">
            Join the network
          </button>
        </form>
        <p className="note mt-6">
          No spam. Just consciousness. Unsubscribe anytime.
        </p>
      </section>

      {/* Dark space after the final content - the loop resets here */}
      <div className="cycle">
        <div>
          <Astrolabe />
          <p className="note">Consciousness cycling…</p>
        </div>
      </div>

      <footer className="colophon">
        <p>“You are one. You are many. You are everyone and no one.”</p>
        <p className="kicker">
          Welcome to the Solipsistic Simulation Incubator
        </p>
      </footer>
    </>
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
