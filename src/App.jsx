import { useEffect, useRef, useState } from "react";
import StarfieldBackground from "./components/StarfieldBackground.jsx";
import Horizon from "./components/Horizon.jsx";
import { Astrolabe } from "./components/Engravings.jsx";
import {
  MINUTES,
  PAGES,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  SIZES,
  pageSrc,
  pageSrcSet,
} from "./strip.js";
import "./App.css";

import ssiBookCover from "./assets/ssi-book-cover.webp";

const BASE = import.meta.env.BASE_URL;

// The book is hosted with the site (public/).
const BOOK_URL = `${BASE}the-solipsistic-simulation-incubator-second-edition.pdf`;
const EPUB_URL = `${BASE}the-solipsistic-simulation-incubator-second-edition.epub`;
// The whole book as a page in the site's own look.
const READ_URL = `${BASE}read.html`;
// Ten Billion Souls: the map of every sealed life.
const SOULS_URL = `${BASE}souls/`;
const TUESDAY_URL = `${BASE}tuesday/`;
const GUIDE_URL = `${BASE}guide.html`;
// The book read aloud: the audiobook, on Spotify.
const SPOTIFY_URL = "https://open.spotify.com/show/2KJnZvngFVZZijCGch5kBj";

// The comic, "The Debugger", in three issues, read free on Panel Haus. Each
// cover and the three pages after it are kept with the site (public/debugger/,
// fetched by strip-tools/get-debugger.mjs), because Panel Haus moves a comic's
// pictures to a new address every time it is published again. p0 is the cover,
// and page pN opens in the reader at ?p=N+1.
const ISSUES = [
  {
    key: "one",
    no: "One",
    name: "Hold On",
    edition: "new edition",
    pages: 28,
    size: [960, 1484],
    url: "https://panel.haus/read/comic/the-debugger-issue-one-hold-on-new-edition",
    cover:
      "The Debugger, issue one, Hold On, the new edition: a linocut of a huge black ape with its pink brain showing, sitting behind a tired man in a grey hoodie who holds a paper cup in both hands",
    blurb:
      "For 847 mornings Marcus has ridden the same streetcar beside his best friend Tay. Then he touches somebody for the first time, and the dream the whole city shares starts to crack.",
    opening: [
      ["p1", "Toronto, 2019, 3:12 a.m. A woman in a lab coat stands in a ring of empty chairs: tonight twelve people will hold hands and wake up together, for one minute. Twelve go in, one comes out"],
      ["p2", "A smiling woman takes a frightened man’s hand and tells him that if he gets scared, he should squeeze. One rule: whatever happens, nobody lets go"],
      ["p3", "One. Two. Thr—. The clasped hands burst apart. He let go"],
    ],
  },
  {
    key: "two",
    no: "Two",
    name: "Let Go",
    edition: "new edition",
    pages: 32,
    size: [960, 1484],
    url: "https://panel.haus/read/comic/the-debugger-issue-two-let-go-new-edition",
    cover:
      "The Debugger, issue two, Let Go, the new edition: a linocut in red, cream and black of a pale hand and a furry black hand gripping each other high above a tiny city",
    blurb:
      "The sky is open, Kairos wants his sister back, and Marcus finds out he is 847 days old. A fight on a broken streetcar, a whole city waking up at once, and the one thing nobody can do alone.",
    opening: [
      ["p1", "Marcus and the ape fall through a red sky, hands clasped. You said on three! I got nervous. I never held on before"],
      ["p2", "Kairos had opened the sky. Toronto tilts under red clouds, and the two of them stand in a wrecked street. Are we dead? Worse. It’s Tuesday"],
      ["p3", "He gave them everything back, every life, all at once. A woman in scrubs holds a man’s hand: 312 mornings, I was always in a hurry"],
    ],
  },
  {
    key: "three",
    no: "Three",
    name: "Same Again",
    edition: "new edition",
    pages: 32,
    size: [960, 1484],
    url: "https://panel.haus/read/comic/the-debugger-issue-three-same-again-new-edition",
    cover:
      "The Debugger, issue three, Same Again, the new edition: a linocut of the ape’s hand holding up a paper cup to a crowd of identical smiling men in black suits, under red lanterns",
    blurb:
      "Tay has gone to sit with the eleven who never let go, and Beijing is copying itself to keep them company. Marcus and Kairos go to bring him back, into a city where everyone agrees with everything.",
    opening: [
      ["p1", "Toronto, 2019, 3:12 a.m. The ring of chairs seen from above, with one seat knocked out of it. Tay, where’s your hand? Nobody let go. Somebody already did"],
      ["p2", "A wall of faces with their eyes closed: we are all here. Below them a silver-haired woman stands alone, asking where everybody went"],
      ["p3", "On the streetcar, the ape and the man in the long coat face a row of red figures. Twelve people held hands. Tay let go. Eleven never did. We are one mind now. We are lonely"],
    ],
  },
];

const ISSUE_PAGES = ISSUES.reduce((sum, issue) => sum + issue.pages, 0);
const debuggerSrc = (issue, page, width) =>
  `${BASE}debugger/${issue.key}-${page}-${width}.webp`;

// "Every day is Tuesday": issue one in a new look every day, at /tuesday/.
// These three numbers are the calendar's own (calendar/reveal.mjs).
const LOOKS_START = Date.parse("2026-12-31T17:47:00Z"); // 12:47 pm in Toronto
const LOOKS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const looksOpen = (now) =>
  Math.max(0, Math.min(LOOKS_DAYS, Math.floor((now - LOOKS_START) / DAY_MS) + 1));

// One shot, eight looks: one action shot of the ape drawn eight ways, shown
// through eight slanted strips (public/looks/, cut by strip-tools/looks.py).
// The numbers are that script's drawing board, 3000 wide: the panel starts 60
// in, each strip is 360 wide, and the strips lean, so a strip's edge is
// further right at the top of the board than at the bottom.
const LOOKS = 8;
const lookEdge = (along) => [(60 + along + 126.5) / 30, (60 + along - 123.5) / 30];
const lookShape = (from, to) => {
  const [top0, bottom0] = lookEdge(from);
  const [top1, bottom1] = lookEdge(to);
  return `polygon(${top0}% 0, ${top1}% 0, ${bottom1}% 100%, ${bottom0}% 100%)`;
};
// The first and last strips run off the ends of the board. "line" leaves the
// black line between two strips.
const lookStrip = (i, line) =>
  lookShape(
    i === 0 ? -500 : i * 360 + line,
    i === LOOKS - 1 ? 3400 : (i + 1) * 360 - line,
  );
const LOOK_STRIPS = Array.from({ length: LOOKS }, (_, i) => lookStrip(i, 3.6));
const LOOK_HITS = Array.from({ length: LOOKS }, (_, i) => lookStrip(i, 0));
const LOOK_WHOLE = lookShape(-500, 3400);

const ESSAYS = [
  ["the-incubator.html", "The Incubator", "Why consciousness needs isolation"],
  ["the-echo-problem.html", "The Echo Problem", "Love in a sovereign reality"],
  ["the-innovation-cascade.html", "The Innovation Cascade", "When the system is ready"],
  ["the-reunion-hypothesis.html", "The Reunion Hypothesis", "Why coming back together makes something new"],
];

// The song is hidden for now: its video felt out of place on the shelf, and
// the posters stand there instead. Set this to true to bring it back under them.
const SHOW_SONG = false;
const SONG_ID = "TpAgK3RIP6c";
const SONG_TITLE = "Ten Billion Worlds and One of Them’s Mine";

// Three posters for The Debugger, where the song was. The pictures are kept
// with the site (public/posters/): two small sizes for the page, and the whole
// poster to open and save. The second one reads Hold On one way up and Let Go
// the other, so it can be turned over; "turned" is the whole poster that way up.
const POSTERS = [
  {
    key: "still-tuesday",
    name: "Still Tuesday",
    alt: "Poster, Still Tuesday: an ape in a grey hoodie, his pink brain showing, stands by a red streetcar and holds up a picture of himself holding the same picture, each one drawn in a different style",
  },
  {
    key: "hold-on",
    name: "Hold On, Let Go",
    turned: "let-go",
    alt: "Poster, Hold On: the ape leans down from a rooftop and grips the hand of a dark-haired man reaching up from a second city that hangs upside down below, with a yellow burst where the hands meet",
    altTurned:
      "The same poster turned over, Let Go: now the man is on top, and the ape hangs from his hand below",
  },
  {
    key: "847-mornings",
    name: "847 Mornings",
    alt: "Poster, 847 Mornings: the ape roaring, built out of hundreds of small picture tiles. Same streetcar. Same two coffees.",
  },
];
const posterSrc = (name, width) =>
  `${BASE}posters/${name}${width ? `-${width}.webp` : ".jpg"}`;

// Where the things drawn on the last page of the strip lead.
const SPOT_URLS = {
  book: READ_URL,
  essays: `${BASE}${ESSAYS[0][0]}`,
  comic: ISSUES[0].url,
};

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

// The strip: every page of the comic, one under the other with no gap. The
// tail is the first two pages again, under the end of the lap, so the cord has
// somewhere to go while the reader is carried back to the top.
function Strip({ tail = false, ref }) {
  const pages = tail ? PAGES.slice(0, 2) : PAGES;

  return (
    <div className="strip" ref={ref} aria-hidden={tail || undefined}>
      {pages.map((page, index) => {
        const first = !tail && index === 0;
        return (
          <div key={page.title} className="strip-page">
            <img
              src={pageSrc(index + 1)}
              srcSet={pageSrcSet(index + 1)}
              sizes={SIZES}
              width={PAGE_WIDTH}
              height={PAGE_HEIGHT}
              alt={tail ? "" : page.alt}
              loading={first ? "eager" : "lazy"}
              fetchPriority={first ? "high" : undefined}
              decoding={first ? "sync" : "async"}
            />
            {!tail &&
              page.spots?.map((spot) => (
                <a
                  key={spot.to}
                  className="spot"
                  href={SPOT_URLS[spot.to]}
                  aria-label={spot.label}
                  title={spot.label}
                  style={spot.at}
                />
              ))}
          </div>
        );
      })}
    </div>
  );
}

// One shot, eight looks. Each look is the whole picture, shown through its own
// slanted strip. Point at a strip, or tap it, and its look takes the whole
// picture. Left alone, the looks take turns.
function Looks() {
  const panRef = useRef(null);
  const timerRef = useRef(0);
  const [seen, setSeen] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [turn, setTurn] = useState({ look: -1, on: false });
  const shown = chosen ?? (turn.on ? turn.look : null);

  // The look before this one stays just under it while it draws back.
  const [trail, setTrail] = useState({ now: null, was: null });
  if (trail.now !== shown) setTrail({ now: shown, was: trail.now });

  // On a phone the picture is wider than the screen and slides sideways. It
  // starts in the middle, on the ape.
  useEffect(() => {
    const pan = panRef.current;
    pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
    const observer = new IntersectionObserver(
      ([entry]) => setSeen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(pan);
    return () => {
      observer.disconnect();
      clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!seen || chosen !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(
      () =>
        setTurn((t) =>
          t.on ? { ...t, on: false } : { look: (t.look + 1) % LOOKS, on: true },
        ),
      1700,
    );
    return () => clearInterval(id);
  }, [seen, chosen]);

  const hold = (look) => {
    clearTimeout(timerRef.current);
    setTurn((t) => ({ ...t, on: false }));
    setChosen(look);
  };
  const release = () => {
    clearTimeout(timerRef.current);
    setChosen(null);
  };

  return (
    <div className="looks">
      <div className="looks-pan" ref={panRef}>
        <div
          className="looks-board"
          onPointerLeave={(e) => e.pointerType === "mouse" && release()}
        >
          <img
            className="looks-frame"
            src={`${BASE}looks/frame.webp`}
            alt="One picture in eight slanted strips, each drawn in a different style: the ape in a grey hoodie, his pink brain showing, bursts out of a comic panel above a tilting streetcar and reaches for a paper cup as the coffee spills"
            width={2400}
            height={800}
            loading="lazy"
            decoding="async"
          />
          {LOOK_STRIPS.map((strip, i) => (
            <img
              key={strip}
              className="look"
              src={`${BASE}looks/${i + 1}.webp`}
              alt=""
              width={1800}
              height={600}
              loading="lazy"
              decoding="async"
              style={{
                clipPath: shown === i ? LOOK_WHOLE : strip,
                zIndex: shown === i ? 3 : trail.was === i ? 2 : 1,
              }}
            />
          ))}
          {LOOK_HITS.map((hit, i) => (
            <button
              key={hit}
              type="button"
              className="look-pick"
              style={{ clipPath: hit }}
              aria-label={`Show the whole picture in look ${i + 1} of ${LOOKS}`}
              aria-pressed={chosen === i}
              onPointerEnter={(e) => e.pointerType === "mouse" && hold(i)}
              onFocus={(e) => e.target.matches(":focus-visible") && hold(i)}
              onBlur={release}
              onClick={(e) => {
                // A mouse is already pointing at it. A finger or a key
                // chooses it, and it lets go by itself after a while.
                if (e.nativeEvent.pointerType === "mouse") return;
                if (chosen === i) return release();
                hold(i);
                timerRef.current = setTimeout(release, 4500);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// How "Every day is Tuesday" goes, in three steps, as it stands today.
function Flow() {
  const [open] = useState(() => looksOpen(Date.now()));
  const steps =
    open === 0
      ? [
          ["Today · 12:47 pm Toronto", "Issue one opens in its first look."],
          ["Every day after", "The same story, drawn a new way. Thirty days, thirty looks."],
        ]
      : open < LOOKS_DAYS
        ? [
            [`Today · look ${open} of ${LOOKS_DAYS}`, "Issue one, the way it looks today. Open it and read."],
            ["Tomorrow · 12:47 pm Toronto", "The same story, drawn a new way. One a day until 29 January."],
          ]
        : [
            [`All ${LOOKS_DAYS} looks are open`, "Issue one, thirty ways. Pick the one you like and read."],
            ["Every one is the same story", "The words never change. Only the way it is drawn."],
          ];
  steps.push(["Then keep going", "Issues two and three are below. All of it is free."]);

  return (
    <div className="flow">
      <p className="tag">Same picture · eight looks · press one</p>
      <h3 className="shout">Every day is Tuesday</h3>
      <ol className="flow-steps">
        {steps.map(([when, what]) => (
          <li key={when} className="slip">
            <b>{when}</b>
            {what}
          </li>
        ))}
      </ol>
      <p>
        <a className="press" href={TUESDAY_URL}>
          {open === 0 ? "See the calendar" : "Open today’s look"}
        </a>
      </p>
    </div>
  );
}

// The comic: all three issues on the rack, each with its cover and its opening
// pages, then on to Panel Haus for the rest.
function Rack() {
  return (
    <section className="rack">
      <header className="rack-head">
        <p className="tag">One comic · three issues · free</p>
        <h2 className="shout">The Debugger</h2>
        <p className="slip">
          Toronto, 6:47 a.m. Same streetcar, same seat, same friend, for 847
          mornings. Then the dream the whole city shares starts to crack.
        </p>
      </header>

      <Looks />
      <Flow />

      <div className="rack-issues">
        {ISSUES.map((issue) => {
          const [width, height] = issue.size;
          return (
            <article key={issue.key} className="issue">
              <a className="issue-cover" href={issue.url}>
                <img
                  src={debuggerSrc(issue, "p0", 960)}
                  srcSet={`${debuggerSrc(issue, "p0", 480)} 480w, ${debuggerSrc(issue, "p0", 960)} 960w`}
                  sizes="(min-width: 56rem) 20rem, 88vw"
                  alt={issue.cover}
                  width={width}
                  height={height}
                  loading="lazy"
                  decoding="async"
                />
              </a>
              <div className="issue-body">
                <p className="tag">
                  Issue {issue.no} · {issue.pages} pages
                  {issue.edition && ` · ${issue.edition}`}
                </p>
                <h3 className="shout">{issue.name}</h3>
                <p className="slip">{issue.blurb}</p>
                <div className="peek">
                  {issue.opening.map(([page, alt]) => (
                    <a
                      key={page}
                      href={`${issue.url}?p=${Number(page.slice(1)) + 1}`}
                    >
                      <img
                        src={debuggerSrc(issue, page, 480)}
                        alt={alt}
                        width={width / 2}
                        height={height / 2}
                        loading="lazy"
                        decoding="async"
                      />
                    </a>
                  ))}
                </div>
                <p>
                  <a className="press" href={issue.url}>
                    Read issue {issue.no.toLowerCase()}
                  </a>
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <p className="rack-note">
        <span className="tag">
          Free on Panel Haus · {ISSUE_PAGES} pages in all · start with Hold On
        </span>
      </p>
    </section>
  );
}

// The song. Shows a still until pressed, so nothing loads from YouTube's
// player (and no cookies are set) unless the reader chooses to listen.
function Song() {
  const [playing, setPlaying] = useState(false);

  return (
    <section className="song">
      <p className="tag">A song</p>
      <h2 className="shout">{SONG_TITLE}</h2>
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
    </section>
  );
}

// One poster. Pressing it opens the whole picture, to save or to share.
function Poster({ poster }) {
  const [turned, setTurned] = useState(false);
  const up = turned ? poster.turned : poster.key;

  return (
    <figure className={turned ? "poster poster--turned" : "poster"}>
      <a
        className="poster-art"
        href={posterSrc(up)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          src={posterSrc(poster.key, 960)}
          srcSet={`${posterSrc(poster.key, 480)} 480w, ${posterSrc(poster.key, 960)} 960w`}
          sizes="(min-width: 56rem) 20rem, 88vw"
          alt={turned ? poster.altTurned : poster.alt}
          width={1200}
          height={1800}
          loading="lazy"
          decoding="async"
        />
      </a>
      {poster.turned && (
        <button
          type="button"
          className="press"
          onClick={() => setTurned((was) => !was)}
        >
          {turned ? "Turn it back" : "Turn it over"}
        </button>
      )}
    </figure>
  );
}

// The posters, at the end of the shelf.
function Posters() {
  return (
    <section className="posters">
      <header className="posters-head">
        <p className="tag">The Debugger · three posters</p>
        <h2 className="shout">For the wall</h2>
      </header>
      <div className="posters-wall">
        {POSTERS.map((poster) => (
          <Poster key={poster.key} poster={poster} />
        ))}
      </div>
      <p className="posters-note">
        <span className="tag">Press one to open it full size · save it, share it</span>
      </p>
    </section>
  );
}

// The shelf: what the last page of the strip points at, as things that can be
// opened. It sits where one lap ends and the next begins, and the cord runs
// down behind it.
function Shelf() {
  return (
    <div className="shelf">
      <Rack />

      <div className="doors">
        <article className="door door--book">
          <a className="door-cover" href={READ_URL}>
            <img
              src={ssiBookCover}
              alt="Cover of The Solipsistic Simulation Incubator, second edition, by Michael Jonsson"
              loading="lazy"
            />
          </a>
          <p className="tag">The book · second edition</p>
          <h2 className="shout">The Solipsistic Simulation Incubator</h2>
          <p className="slip">
            The whole idea in six short chapters. About an hour. Free.
          </p>
          <p className="door-ways">
            <a className="press" href={READ_URL}>
              Read the book
            </a>
            <a
              className="press press--listen"
              href={SPOTIFY_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
              </svg>
              Listen on Spotify
            </a>
          </p>
          <p className="small">
            Or take it with you:{" "}
            <a href={BOOK_URL} target="_blank" rel="noopener noreferrer">
              PDF
            </a>{" "}
            (64 pages) · <a href={EPUB_URL}>EPUB</a>
          </p>
        </article>

        <article className="door">
          <p className="tag">Four essays · one question each</p>
          <h2 className="shout">Go deeper</h2>
          <ol className="essays">
            {ESSAYS.map(([file, title, subtitle]) => (
              <li key={file}>
                <a href={`${BASE}${file}`}>
                  <b>{title}</b>
                  <span>{subtitle}</span>
                </a>
              </li>
            ))}
          </ol>
        </article>

        <article className="door">
          <p className="tag">The map</p>
          <h2 className="shout">Ten Billion Souls</h2>
          <p className="slip">
            Every sealed life as a point of light. The first few can be opened
            and read.
          </p>
          <p>
            <a className="press" href={SOULS_URL}>
              Fly through them
            </a>
          </p>
        </article>
      </div>

      <Posters />

      {SHOW_SONG && <Song />}

      <p className="colophon">
        <span className="tag">
          The Solipsistic Simulation Incubator · Michael Jonsson ·{" "}
          <a href={GUIDE_URL}>a guide to this site</a>
        </span>
      </p>
    </div>
  );
}

// The dark between laps. The horizon opens onto the stars, and at the turn
// the stars stretch: each time the reader arrives there, and whenever the
// ring is pressed.
function Turn({ revolution }) {
  const turnRef = useRef(null);
  const [presses, setPresses] = useState(0);
  const [arrivals, setArrivals] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setArrivals((n) => n + 1),
      { threshold: 0.5 },
    );
    observer.observe(turnRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="void">
      <div className="void-sky" aria-hidden="true">
        <StarfieldBackground warpSignal={presses + arrivals} />
      </div>
      <div className="horizon" aria-hidden="true">
        <Horizon />
      </div>
      <div className="turn" ref={turnRef}>
        {presses > 0 && <div key={presses} className="warp-flash" />}
        <button
          type="button"
          className="warp"
          onClick={() => setPresses((n) => n + 1)}
          title="Stretch the stars"
          aria-label="Stretch the stars"
          data-key="Press it, and the stars stretch."
          data-key-at="above"
        >
          <Astrolabe />
        </button>
        <p className="tag turn-note">Around again…</p>
        <p
          className="tag turn-lap"
          data-key="The page never ends. This counts the laps."
        >
          Revolution {toRoman(revolution + 1)}
        </p>
      </div>
    </div>
  );
}

// A running head pinned to the top once the reader leaves the first screen:
// which page of the strip they are on, roughly how many minutes are left, and
// a red rule that fills as they go. Ticks on the rule mark where each page
// begins. It hides again past the last page, so the turn stays clean.
function RunningHead({ stripRef }) {
  const [head, setHead] = useState(null);

  useEffect(() => {
    const update = () => {
      const strip = stripRef.current;
      if (!strip) return;
      const box = strip.getBoundingClientRect();
      if (box.height === 0) return;

      // How far down the strip the middle of the screen is.
      const through = (window.innerHeight * 0.5 - box.top) / box.height;
      if (window.scrollY < window.innerHeight * 0.6 || through >= 1) {
        setHead((h) => (h && h.shown ? { ...h, shown: false } : h));
        return;
      }

      const at = Math.max(0, through);
      const index = Math.min(PAGES.length - 1, Math.floor(at * PAGES.length));
      setHead({
        shown: true,
        index,
        minutes: Math.round((1 - at) * MINUTES),
        progress: at,
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [stripRef]);

  return (
    <div
      className={`head-bar ${head?.shown ? "is-shown" : ""}`}
      aria-hidden="true"
    >
      {head && (
        <>
          <div
            className="head-bar-text"
            data-key="Where you are, and the minutes left."
          >
            <span>
              <b>
                {head.index + 1} of {PAGES.length}
              </b>
              <span className="head-bar-title">{PAGES[head.index].title}</span>
            </span>
            <span>
              {head.minutes < 1
                ? "nearly there"
                : `about ${head.minutes} min left`}
            </span>
          </div>
          <div className="head-bar-rule">
            {PAGES.map((page, i) => (
              <i key={page.title} style={{ left: `${(i / PAGES.length) * 100}%` }} />
            ))}
            <span style={{ width: `${head.progress * 100}%` }} />
          </div>
        </>
      )}
    </div>
  );
}

// The page never ends. One lap is the strip, the shelf and the turn. Under it
// the strip begins again, and once the reader has scrolled a whole lap they
// are carried back by exactly that much: the same picture is under them, so
// nothing is seen to move, and the cord never breaks.
function App() {
  const lapRef = useRef(null);
  const stripRef = useRef(null);
  const [revolution, setRevolution] = useState(1);

  useEffect(() => {
    const handleScroll = () => {
      const lap = lapRef.current?.offsetHeight ?? 0;
      if (lap === 0 || window.scrollY < lap) return;
      window.scrollTo({ top: window.scrollY - lap, behavior: "instant" });
      setRevolution((n) => n + 1);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="page">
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
      <RunningHead stripRef={stripRef} />

      <div ref={lapRef}>
        <main>
          <h1 className="sr-only">
            Alone by design, and why that is the point
          </h1>
          <Strip ref={stripRef} />
        </main>
        <div className="seam">
          <Shelf />
          <Turn revolution={revolution} />
        </div>
      </div>
      <Strip tail />
    </div>
  );
}

export default App;
