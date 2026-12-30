// The Tuesday calendar. days.json is written when the site is built, and holds
// only the mornings that have come: see calendar/README.md. A closed card
// shows its cover blurred; the sharp one arrives with its morning.
(() => {
  const READ = "https://panel.haus/read";
  const SEEN = "ssi.tuesday.seen";
  const FIRST_AT = Date.parse("2026-12-31T17:47:00Z");
  const DAY = 86400000;
  const $ = (id) => document.getElementById(id);
  const NOT_YET = ["Not yet. It's still Tuesday.", "Marcus tried that too.", "He brings two coffees. You bring patience.", "This morning hasn't happened. Again.", "Careful. It's hot."];
  let days = Array.from({ length: 30 }, (_, i) => ({ n: i + 1, morning: 846 + i, at: new Date(FIRST_AT + i * DAY).toISOString() }));
  let taps = 0;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  // The date is the day in Toronto, wherever the reader is.
  const date = (d, month) => new Date(d.at).toLocaleDateString("en-GB", { day: "numeric", month, timeZone: "America/Toronto" });
  const remember = (n) => { try { localStorage.setItem(SEEN, n); } catch { /* private window */ } };
  const seen = () => { try { return Number(localStorage.getItem(SEEN)) || 0; } catch { return 0; } };

  function openDay(d, latest) {
    const today = latest && Date.now() - Date.parse(d.at) < DAY;
    const a = el("a");
    a.href = d.link || READ;
    a.setAttribute("aria-label", `${today ? "Today: m" : "M"}orning ${d.morning}, ${date(d, "long")}. ${d.style}. ${d.link ? "Read this edition" : "Read on Panel Haus"}`);
    const img = el("img");
    img.src = `/tuesday/covers/${d.morning}-480.webp`;
    img.srcset = `${img.src} 480w, /tuesday/covers/${d.morning}-960.webp 960w`;
    img.sizes = "(max-width: 40rem) 31vw, 10.5rem";
    img.alt = "";
    a.append(img);
    if (latest) a.append(el("span", "tag", today ? "Read today" : "Newest"));
    return a;
  }

  function closedDay(d) {
    const late = Date.parse(d.at) <= Date.now();
    const b = el("button");
    b.type = "button";
    b.setAttribute("aria-label", `Morning ${d.morning}, ${date(d, "long")}: still closed`);
    const when = el("span", "when");
    when.append(el("b", "", d.morning), date(d, "short"));
    // A blurred glimpse of the cover: its colours, not its drawing.
    const veil = el("img", "veil");
    veil.src = `/tuesday/blur/${d.morning}.webp`;
    veil.alt = "";
    veil.addEventListener("error", () => veil.remove());
    b.append(veil, d.n === 30 ? el("span", "mark mark--all", "ALL") : el("span", "mark", "?"), when);
    b.addEventListener("click", () => {
      $("says").textContent = late ? "This morning is running late. So is Marcus."
        : d.n === 30 ? "The last morning. All of them at once."
        : `${NOT_YET[taps++ % NOT_YET.length]} Come back on ${date(d, "long")}.`;
      b.classList.remove("nope");
      void b.offsetWidth;
      b.classList.add("nope");
    });
    return b;
  }

  function draw() {
    const newest = days.filter((d) => d.open).at(-1);
    const before = seen();
    $("days").replaceChildren(...days.map((d) => {
      const latest = d === newest;
      const li = el("li", `day${latest ? " today" : ""}${latest && d.n > before ? " opening" : ""}`);
      li.append(d.open ? openDay(d, latest) : closedDay(d));
      return li;
    }));
    if (newest) remember(newest.n);
  }

  async function load() {
    try {
      const r = await fetch("/tuesday/days.json", { cache: "no-cache" });
      if (!r.ok) return;
      const fresh = await r.json();
      const changed = JSON.stringify(fresh) !== JSON.stringify(days);
      days = fresh;
      if (changed) draw();
    } catch { /* keep what is on the page; the next look tries again */ }
  }

  function tick() {
    const now = Date.now();
    const next = days.find((d) => Date.parse(d.at) > now);
    const due = days.filter((d) => Date.parse(d.at) <= now).at(-1);
    let words = "That was every Tuesday.", time = "";
    if (due && !due.open && now - Date.parse(due.at) < 3600000) words = `Morning ${due.morning} is waking up`;
    else if (next) {
      const s = Math.floor((Date.parse(next.at) - now) / 1000);
      const two = (v) => String(v).padStart(2, "0");
      words = `Morning ${next.morning} in`;
      time = `${s >= 86400 ? `${Math.floor(s / 86400)}d ` : ""}${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    }
    if ($("clock-words").textContent !== words) $("clock-words").textContent = words;
    $("clock-time").textContent = time;
  }

  draw();
  load();
  tick();
  setInterval(tick, 1000);
  // An open page finds the new cover by itself: every minute while one is due.
  setInterval(() => {
    const now = Date.now();
    if (days.some((d) => !d.open && Date.parse(d.at) <= now && now - Date.parse(d.at) < 7200000)) load();
  }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
