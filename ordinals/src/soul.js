// Shared by every soul page. Inscribed once. It adds what every page has
// in common, so no soul pays for it: the words on how to hold a life, and
// the bar at the foot with "share" and the way to a soul of one's own.
(() => {
  const body = document.body;
  const n = Number(body.dataset.n);
  const number = "#" + n.toLocaleString("en-US");
  // TODO(open): where a shared link should land. For now, the soul in the
  // field on the live site, which any phone can open.
  const home = "https://ssi.design/souls/#" + n;

  const note = document.createElement("aside");
  note.className = "note";
  note.innerHTML =
    "<p>This life was drawn at random. The meaning is made by whoever reads it. A lens, not a prophecy.</p>" +
    "<p><b>The one rule.</b> If living inside this lens makes you less compassionate, it is broken. Throw it away.</p>" +
    "<p><b>If the world goes flat.</b> If a glass wall seems to come down between you and the table, or faces start to look like masks, stop. Talk to someone you trust about how you feel. It is a real condition with real treatment. These pages will still be here.</p>";
  body.append(note);

  const bar = document.createElement("nav");
  bar.className = "bar";
  bar.setAttribute("aria-label", "This soul");
  const share = document.createElement("button");
  share.type = "button";
  share.textContent = "share";
  share.addEventListener("click", async () => {
    const title = document.title;
    try {
      if (navigator.share) return await navigator.share({ title, text: `${title}. One life in ten billion.`, url: home });
      await navigator.clipboard.writeText(home);
      share.textContent = "link copied";
    } catch {
      // The reader closed the share sheet, or the clipboard is not allowed here.
    }
  });
  // TODO(phase 5): the unlock flow. Until then, the field on the live site.
  const unlock = document.createElement("a");
  unlock.href = "https://ssi.design/souls/";
  unlock.target = "_blank";
  unlock.rel = "noopener";
  unlock.textContent = "a soul of your own →";
  bar.append(share, unlock);
  body.append(bar);

  // The number leads to this soul among the others.
  const k = document.querySelector(".k");
  if (k && !k.querySelector("a")) k.innerHTML = `<a href="${home}" target="_blank" rel="noopener">${number}</a>`;
})();
