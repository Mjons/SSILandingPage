// The key: a "?" that lays a legend over the page and says what each part
// is, the way the key on a map does. It also opens by itself the first
// time someone arrives. Both the front page and the souls map use it.
//
// A page opts in with a <template id="key"> that holds the small card in
// the middle of the key:
//
//   <template id="key" data-store="ssi.key.front" data-first="1800" data-panel="center">
//
//   data-store  where "already seen" is kept, one name per page
//   data-first  how long after load to open on a first visit, in ms;
//               "manual" leaves it to the page to call ssiKey.first()
//   data-panel  where the card prefers to sit: center, left or right
//
// The parts to name carry data-key, a few words. A part with no name of
// its own on screen also gets data-key-name. data-key-at is the side the
// words sit on: below (the default), above, left or right. Only parts on
// screen at the time are named. Anything with data-key-open opens the
// key, and anything inside it with data-key-close closes it. A part with
// data-key-window gets its window in the dark and its ring, but no words.
//
// Where the words do not fit beside their parts, as on a phone, each part
// gets a numbered roundel instead and the card lists the numbers.

(() => {
  const template = document.getElementById("key");
  if (!template) return;
  const STORE = template.dataset.store || "ssi.key";
  const SVG = "http://www.w3.org/2000/svg";

  const style = document.createElement("style");
  style.textContent = `
    .key-open {
      display: inline-grid;
      place-items: center;
      width: 1.9rem;
      height: 1.9rem;
      padding: 0 0 0.12em;
      border: 1px solid rgb(185 154 91 / 0.6);
      border-radius: 50%;
      background: rgb(12 11 9 / 0.65);
      color: #b99a5b;
      font: italic 1.15rem/1 "IM Fell French Canon", "IM Fell English", Georgia, serif;
      letter-spacing: 0;
      text-transform: none;
      cursor: pointer;
      transition: color 0.2s, border-color 0.2s;
    }
    .key-open:hover,
    .key-open:focus-visible {
      border-color: #e9e0cd;
      color: #e9e0cd;
      outline: none;
    }

    dialog.key {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: 0;
      border: 0;
      overflow: hidden;
      background: transparent;
      color: #e9e0cd;
      font: 400 1rem/1.5 "IM Fell English", Georgia, serif;
    }
    dialog.key::backdrop {
      background: transparent;
    }
    .key-dim {
      position: absolute;
      inset: 0;
    }
    .key-caps,
    .key-label b,
    .key-legend b {
      font-family: "IM Fell English SC", "IM Fell English", Georgia, serif;
      font-weight: 400;
      letter-spacing: 0.2em;
      text-transform: lowercase;
    }

    .key-label {
      position: absolute;
      max-width: 18rem;
      line-height: 1.3;
      text-shadow: 0 0 6px #0c0b09, 0 0 16px #0c0b09;
    }
    .key-label b {
      display: block;
      margin-bottom: 0.15rem;
      font-size: 0.75rem;
      color: #b99a5b;
    }
    .key-label span {
      font-style: italic;
      font-size: 1.05rem;
    }

    .key-num,
    .key-legend i {
      display: inline-grid;
      place-items: center;
      width: 1.35rem;
      height: 1.35rem;
      border-radius: 50%;
      background: #e4492e;
      color: #0c0b09;
      font: 400 0.8rem/1 "IM Fell English", Georgia, serif;
      font-style: normal;
    }
    .key-num {
      position: absolute;
      translate: -50% -50%;
      box-shadow: 0 0 0 3px #0c0b09;
    }

    .key-panel {
      position: absolute;
      width: min(25rem, calc(100vw - 2rem));
      max-height: calc(100vh - 2rem);
      overflow-y: auto;
      padding: 1.5rem 1.6rem 1.3rem;
      border: 3px double rgb(185 154 91 / 0.55);
      background: #0c0b09;
    }
    .key-kicker,
    .key-foot {
      margin: 0;
      font-family: "IM Fell English SC", "IM Fell English", Georgia, serif;
      font-size: 0.78rem;
      letter-spacing: 0.2em;
      text-transform: lowercase;
      color: #b99a5b;
    }
    .key-foot {
      margin-top: 1rem;
      color: #7f7766;
    }
    .key-foot a {
      color: #b3aa94;
      text-decoration: none;
      border-bottom: 1px solid rgb(185 154 91 / 0.55);
      white-space: nowrap;
    }
    .key-foot a:hover,
    .key-foot a:focus-visible {
      color: #e9e0cd;
    }
    .key-panel h2 {
      margin: 0.25rem 0 0.6rem;
      font: 400 2rem/1.1 "IM Fell French Canon", "IM Fell English", Georgia, serif;
      color: #e9e0cd;
    }
    .key-lede {
      margin: 0 0 1.1rem;
      font-style: italic;
      font-size: 1.05rem;
      line-height: 1.45;
      color: #b3aa94;
    }

    .key-map {
      margin: 0 0 1.3rem;
      padding: 0;
      list-style: none;
    }
    .key-map li {
      display: flex;
      align-items: baseline;
      gap: 0.6rem;
      padding: 0.5rem 0;
      border-top: 1px solid rgb(233 224 205 / 0.16);
    }
    .key-map li:last-child {
      border-bottom: 1px solid rgb(233 224 205 / 0.16);
    }
    .key-map a,
    .key-map button {
      flex: none;
      padding: 0;
      border: 0;
      background: none;
      color: #e9e0cd;
      font: italic 1.2rem/1.3 "IM Fell French Canon", "IM Fell English", Georgia, serif;
      text-decoration: none;
      cursor: pointer;
      transition: color 0.2s;
    }
    .key-map a:hover,
    .key-map button:hover,
    .key-map a:focus-visible,
    .key-map button:focus-visible {
      color: #e4492e;
      outline: none;
    }
    .key-map span {
      flex: 1;
      display: flex;
      align-items: baseline;
      gap: 0.6rem;
      font-size: 0.92rem;
      color: #b3aa94;
      text-align: right;
    }
    .key-map span::before {
      content: "";
      flex: 1;
      min-width: 0.8rem;
      border-bottom: 1px dotted #7f7766;
      translate: 0 -0.28em;
    }

    .key-moves {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.35rem 1.2rem;
      margin: 0 0 1.3rem;
    }
    .key-moves div {
      display: flex;
      align-items: baseline;
      gap: 0.6rem;
    }
    .key-moves dt {
      min-width: 3.6rem;
      font-family: "IM Fell English SC", "IM Fell English", Georgia, serif;
      font-size: 0.8rem;
      letter-spacing: 0.18em;
      text-transform: lowercase;
      color: #b99a5b;
    }
    .key-moves dd {
      margin: 0;
      font-style: italic;
    }

    .key-legend {
      margin: 0 0 1.3rem;
      padding: 0;
      list-style: none;
    }
    .key-legend li {
      display: grid;
      grid-template-columns: 1.35rem 1fr;
      gap: 0.75rem;
      align-items: baseline;
      padding: 0.3rem 0;
      line-height: 1.35;
    }
    .key-legend b {
      margin-right: 0.4em;
      font-size: 0.75rem;
      color: #b99a5b;
    }
    .key-legend span {
      font-style: italic;
    }

    .key-go {
      padding: 0.65rem 1.3rem;
      border: 1px solid #e4492e;
      background: none;
      color: #e9e0cd;
      font-family: "IM Fell English SC", "IM Fell English", Georgia, serif;
      font-size: 0.85rem;
      letter-spacing: 0.22em;
      text-transform: lowercase;
      cursor: pointer;
      transition: background 0.2s, color 0.2s;
    }
    .key-more {
      margin-left: 1.1rem;
      padding: 0.65rem 0;
      border: 0;
      background: none;
      color: #b99a5b;
      font-family: "IM Fell English SC", "IM Fell English", Georgia, serif;
      font-size: 0.85rem;
      letter-spacing: 0.2em;
      text-transform: lowercase;
      cursor: pointer;
    }
    .key-more:hover,
    .key-more:focus-visible {
      color: #e9e0cd;
      outline: none;
    }
    .key-strip {
      padding: 0.9rem 1.2rem;
    }
    .key-strip .key-legend {
      margin-bottom: 0.8rem;
    }
    .key-go:hover,
    .key-go:focus-visible {
      background: #e4492e;
      color: #0c0b09;
      outline: none;
    }

    @media (pointer: coarse) {
      .key-mouse {
        display: none !important;
      }
    }
    @media not all and (pointer: coarse) {
      .key-touch {
        display: none !important;
      }
    }

    dialog.key[open] > * {
      animation: key-in 0.4s ease both;
    }
    dialog.key[open] > .key-panel {
      animation-delay: 0.08s;
    }
    @keyframes key-in {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      dialog.key[open] > * {
        animation: none;
      }
    }
  `;
  document.head.append(style);

  const dialog = document.createElement("dialog");
  dialog.className = "key";
  dialog.setAttribute("aria-label", template.dataset.label || "What is what on this page");
  document.body.append(dialog);

  const make = (tag, attrs = {}, ns) => {
    const node = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const overlap = (a, b, gap) =>
    a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // A part counts only if it is on screen now and can be seen.
  function onScreen(node) {
    if (!node.getClientRects().length) return false;
    if (node.checkVisibility && !node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = node.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return r.width > 0 && r.height > 0 && cx > 0 && cx < innerWidth && cy > 0 && cy < innerHeight;
  }

  function lay() {
    const W = innerWidth, H = innerHeight;
    const all = [...document.querySelectorAll("[data-key], [data-key-window]")]
      .filter((node) => !dialog.contains(node) && onScreen(node))
      .map((node) => ({ node, r: node.getBoundingClientRect() }))
      .map(({ node, r }, k, list) => {
        // A margin round each window, narrowed where two parts sit close,
        // so neighbouring windows never run into each other.
        let pad = 7;
        list.forEach((o, j) => {
          if (j === k) return;
          const gx = Math.max(o.r.left - r.right, r.left - o.r.right);
          const gy = Math.max(o.r.top - r.bottom, r.top - o.r.bottom);
          const gap = Math.max(gx, gy);
          if (gap >= 0 && gap < 16) pad = Math.min(pad, Math.max(1, gap / 2 - 1));
        });
        return {
          box: { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 },
          round: Math.abs(r.width - r.height) < 8,
          at: node.dataset.keyAt || "below",
          name: node.dataset.keyName || "",
          line: node.dataset.key,
        };
      });
    // Windows with no words are lit, but neither labelled nor numbered.
    const marks = all.filter((m) => m.line);

    dialog.replaceChildren();
    const svg = make("svg", { class: "key-dim", width: W, height: H, viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" }, SVG);
    dialog.append(svg);

    // Wide enough: the card and the named parts together, at a glance.
    if (W >= 720) {
      const panel = card();
      const box = cardSpot(panel, all, W, H);
      const labels = box && besides(marks, [box], all);
      if (labels) {
        place(panel, box);
        draw(svg, all, marks, labels, W, H);
        return;
      }
      panel.remove();
    }

    // Otherwise one thing at a time: the card first, then the parts.
    if (view === "card" || !marks.length) {
      const panel = card();
      if (marks.length) {
        const more = Object.assign(make("button", { type: "button", class: "key-more" }), { textContent: "what is what →" });
        panel.querySelector(".key-go")?.after(more);
      }
      dim(svg, [], W, H);
      place(panel, { x: (W - panel.offsetWidth) / 2, y: Math.max(16, (H - panel.offsetHeight) / 2) });
      return;
    }

    const strip = make("div", { class: "key-panel key-strip" });
    const back = Object.assign(make("button", { type: "button", class: "key-more key-back" }), { textContent: "← back" });
    const go = template.content.querySelector(".key-go")?.cloneNode(true) || Object.assign(make("button", { type: "button", class: "key-go", "data-key-close": "" }), { textContent: "close" });
    go.removeAttribute("autofocus");
    strip.append(go, back);
    dialog.append(strip);
    // The strip goes at the foot, the head or the middle: wherever it
    // covers fewest parts.
    const sw = strip.offsetWidth, sh = strip.offsetHeight;
    const spots = [H - sh - 12, 12, (H - sh) / 2].map((y) => ({ x: (W - sw) / 2, y: Math.max(12, y), w: sw, h: sh }));
    const covered = (box) => all.filter((m) => overlap(box, m.box, 10)).length;
    const spot = spots.reduce((best, box) => (covered(box) < covered(best) ? box : best));
    const labels = besides(marks, [spot], all);
    if (labels) {
      place(strip, spot);
      draw(svg, all, marks, labels, W, H);
    } else {
      numbered(svg, strip, all, marks, W, H);
    }
  }

  // The card: what the page put in its template.
  function card() {
    const panel = make("div", { class: "key-panel" });
    panel.append(template.content.cloneNode(true));
    dialog.append(panel);
    return panel;
  }

  // Where the card can sit without covering any of the parts. Null if nowhere.
  function cardSpot(panel, all, W, H) {
    const pw = panel.offsetWidth, ph = panel.offsetHeight;
    const spots = {
      center: [(W - pw) / 2, (H - ph) / 2],
      left: [24, (H - ph) / 2],
      right: [W - pw - 24, (H - ph) / 2],
    };
    for (const name of [template.dataset.panel || "center", "center", "left", "right"]) {
      const [x, y] = spots[name];
      const box = { x, y: Math.max(16, y), w: pw, h: ph };
      if (x >= 16 && x + pw <= W - 16 && box.y + ph <= H - 16 && !all.some((m) => overlap(box, m.box, 14))) return box;
    }
    return null;
  }

  // The words beside their parts. Null if any of them will not fit.
  function besides(marks, kept, all) {
    const GAP = 30;
    const taken = [...kept];
    const out = [];
    const made = [];
    for (const m of marks) {
      const label = make("div", { class: "key-label" });
      if (m.name) label.append(Object.assign(make("b"), { textContent: m.name }));
      label.append(Object.assign(make("span"), { textContent: m.line }));
      dialog.append(label);
      made.push(label);
      const lw = label.offsetWidth, lh = label.offsetHeight;
      const { x, y, w, h } = m.box;
      const cx = x + w / 2, cy = y + h / 2;
      const sides = [m.at, ...["below", "left", "right", "above"].filter((s) => s !== m.at)];
      let found = null;
      for (const side of sides) {
        let box;
        if (side === "below" || side === "above") {
          const lx = clamp(cx - lw / 2, 16, innerWidth - 16 - lw);
          const ly = side === "below" ? y + h + GAP : y - GAP - lh;
          box = { x: lx, y: ly, w: lw, h: lh };
        } else {
          const lx = side === "left" ? x - GAP - lw : x + w + GAP;
          box = { x: lx, y: clamp(cy - lh / 2, 16, innerHeight - 16 - lh), w: lw, h: lh };
        }
        const inside = box.x >= 12 && box.y >= 12 && box.x + box.w <= innerWidth - 12 && box.y + box.h <= innerHeight - 12;
        if (inside && !taken.some((t) => overlap(box, t, 10)) && !all.some((o) => overlap(box, o.box, 6))) {
          found = { box, side };
          break;
        }
      }
      if (!found) {
        for (const node of made) node.remove();
        return null;
      }
      taken.push(found.box);
      // The words lean toward the line that leads to them.
      const align =
        found.side === "left" ? "right" : found.side === "right" ? "left" : cx < found.box.x + lw / 3 ? "left" : cx > found.box.x + (2 * lw) / 3 ? "right" : "center";
      label.style.textAlign = align;
      place(label, found.box);
      out.push(found);
    }
    return out;
  }

  function place(node, box) {
    node.style.left = `${box.x}px`;
    node.style.top = `${box.y}px`;
  }

  // The dark, with a window cut for each part, and a ring round each one.
  function dim(svg, marks, W, H) {
    const defs = make("defs", {}, SVG);
    const mask = make("mask", { id: "key-windows" }, SVG);
    mask.append(make("rect", { width: W, height: H, fill: "white" }, SVG));
    for (const m of marks) mask.append(make("rect", { ...rectOf(m), fill: "black" }, SVG));
    defs.append(mask);
    svg.append(defs, make("rect", { width: W, height: H, fill: "rgb(8 7 6 / 0.8)", mask: "url(#key-windows)" }, SVG));
    for (const m of marks) svg.append(make("rect", { ...rectOf(m), fill: "none", stroke: "#b99a5b", "stroke-width": 1 }, SVG));
  }
  const rectOf = (m) => ({ x: m.box.x, y: m.box.y, width: m.box.w, height: m.box.h, rx: m.round ? Math.min(m.box.w, m.box.h) / 2 : 3 });

  function draw(svg, all, marks, labels, W, H) {
    dim(svg, all, W, H);
    marks.forEach((m, k) => {
      const { box, side } = labels[k];
      const { x, y, w, h } = m.box;
      let from, to;
      if (side === "below" || side === "above") {
        const lx = clamp(x + w / 2, box.x + 8, box.x + box.w - 8);
        from = [lx, side === "below" ? y + h : y];
        to = [lx, side === "below" ? box.y - 5 : box.y + box.h + 5];
      } else {
        const ly = clamp(y + h / 2, box.y + 8, box.y + box.h - 8);
        from = [side === "left" ? x : x + w, ly];
        to = [side === "left" ? box.x + box.w + 6 : box.x - 6, ly];
      }
      svg.append(make("line", { x1: from[0], y1: from[1], x2: to[0], y2: to[1], stroke: "#b99a5b", "stroke-opacity": 0.75, "stroke-width": 1 }, SVG));
      // The lozenge from the site's ornament, where the line meets the part.
      svg.append(make("rect", { x: from[0] - 3, y: from[1] - 3, width: 6, height: 6, fill: "#e4492e", transform: `rotate(45 ${from[0]} ${from[1]})` }, SVG));
    });
  }

  // Numbers on the parts, and the same numbers listed in the strip. The
  // strip goes where it hides fewest of them, and a part it still hides is
  // left out of the list rather than listed with a number nobody can see.
  function numbered(svg, strip, all, marks, W, H) {
    const corner = (m) => [clamp(m.box.x + m.box.w, 14, W - 14), clamp(m.box.y, 14, H - 14)];
    let shown = marks, legend = null, box = null;
    for (let round = 0; round < 4; round++) {
      legend?.remove();
      legend = make("ol", { class: "key-legend" });
      shown.forEach((m, k) => {
        const item = make("li");
        const words = make("span");
        if (m.name) words.append(Object.assign(make("b"), { textContent: m.name }));
        words.append(m.line);
        item.append(Object.assign(make("i"), { textContent: k + 1 }), words);
        legend.append(item);
      });
      if (shown.length) strip.prepend(legend);
      const sw = strip.offsetWidth, sh = strip.offsetHeight;
      const spots = [H - sh - 12, 12, (H - sh) / 2].map((y) => ({ x: (W - sw) / 2, y: Math.max(12, y), w: sw, h: sh }));
      const hides = (b, m) => {
        const [x, y] = corner(m);
        return x > b.x - 12 && x < b.x + b.w + 12 && y > b.y - 12 && y < b.y + b.h + 12;
      };
      const count = (b) => shown.filter((m) => hides(b, m)).length;
      box = spots.reduce((best, b) => (count(b) < count(best) ? b : best));
      const left = shown.filter((m) => !hides(box, m));
      if (left.length === shown.length || round === 3) break;
      shown = left;
    }
    dim(svg, [...all.filter((m) => !m.line), ...shown], W, H);
    shown.forEach((m, k) => {
      const [x, y] = corner(m);
      const num = Object.assign(make("span", { class: "key-num", "aria-hidden": "true" }), { textContent: k + 1 });
      num.style.left = `${x}px`;
      num.style.top = `${y}px`;
      // Under the strip, so a number never sits on its words.
      strip.before(num);
    });
    place(strip, box);
  }

  // ── Opening and closing ──────────────────────────────────────────────
  let closedAt = -1e9;
  let view = "card";
  const seen = () => {
    try {
      return localStorage.getItem(STORE) === "1";
    } catch {
      return false;
    }
  };

  function open() {
    if (dialog.open || document.querySelector("dialog[open]")) return;
    try {
      localStorage.setItem(STORE, "1");
    } catch {
      // Storage is switched off; the key will open again next time.
    }
    // Shown first, because nothing in it can be measured until it is.
    view = "card";
    dialog.showModal();
    lay();
    (dialog.querySelector("[autofocus]") || dialog.querySelector(".key-panel button, .key-panel a"))?.focus();
  }
  const close = () => dialog.open && dialog.close();

  // Escape cancels at once, before the close event has had its turn.
  dialog.addEventListener("cancel", () => (closedAt = performance.now()));
  dialog.addEventListener("close", () => {
    closedAt = performance.now();
    dialog.replaceChildren();
  });
  // A click anywhere but the card puts the key away.
  dialog.addEventListener("click", (e) => {
    const turn = e.target.closest(".key-more");
    if (turn) {
      view = turn.classList.contains("key-back") ? "card" : "parts";
      lay();
      dialog.querySelector(view === "card" ? ".key-more" : ".key-go")?.focus();
      return;
    }
    const shut = e.target.closest("[data-key-close]");
    if (shut) {
      if (shut.tagName === "A" && shut.getAttribute("href") === "#") e.preventDefault();
      return close();
    }
    if (!e.target.closest(".key-panel")) close();
  });
  // The page stays where it is underneath, so the windows stay on their parts.
  for (const type of ["wheel", "touchmove"])
    dialog.addEventListener(type, (e) => !e.target.closest(".key-panel") && e.preventDefault(), { passive: false });
  addEventListener("resize", () => dialog.open && requestAnimationFrame(lay));
  // Escape closes the key and nothing more: the key-up that follows is
  // kept from the page, which would otherwise take it as "go back".
  addEventListener("keyup", (e) => e.key === "Escape" && performance.now() - closedAt < 400 && e.stopImmediatePropagation(), true);
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-key-open]")) open();
  });

  window.ssiKey = {
    open,
    close,
    // Opens on a first visit only.
    first: () => !seen() && open(),
  };

  const wait = Number(template.dataset.first);
  if (wait >= 0 && !seen())
    setTimeout(() => {
      // Someone who is already reading is left to it, and offered the key next time.
      if (scrollY < innerHeight * 0.5 && !seen()) open();
    }, wait);
})();
