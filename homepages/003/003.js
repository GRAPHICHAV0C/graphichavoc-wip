/* GRAPHIC HAVOC — Homepage 003: cursor-proximity zoom (first version, easy to remove).
   Words near the cursor scale up slightly and ease back as the cursor moves away.
   Desktop pointers only; off for touch and for prefers-reduced-motion. To remove the effect,
   delete the <script> tag in homepages/003/index.html — the page is unchanged without it. */
(() => {
  "use strict";

  const root = document.querySelector(".home-003 .h3-copy");
  if (!root) return;

  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  const PEAK = 0.10;      // extra scale at the cursor (1.10x); raise for a stronger zoom
  const EASE = 0.14;      // smoothing per frame (lower = softer)
  const MIN_RADIUS = 180;
  const MAX_RADIUS = 380;

  /* Wrap each word in a span, leaving the original spaces and nesting (run-ins) untouched. */
  const words = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node) => {
    const parts = node.nodeValue.split(/(\s+)/);
    if (parts.length < 2 && !node.nodeValue.trim()) return;
    const frag = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement("span");
        span.className = "h3-w";
        span.textContent = part;
        frag.appendChild(span);
        words.push({ el: span, x: 0, y: 0, s: 1, t: 1 });
      }
    });
    node.parentNode.replaceChild(frag, node);
  });
  root.classList.add("is-zoom");

  /* Cache each word's page position (centre). Re-measured on resize and font load. */
  function measure() {
    const sx = window.scrollX, sy = window.scrollY;
    words.forEach((w) => {
      w.el.style.transform = "";
      const r = w.el.getBoundingClientRect();
      w.x = r.left + r.width / 2 + sx;
      w.y = r.top + r.height / 2 + sy;
    });
    words.forEach((w) => { if (w.s !== 1) w.el.style.transform = `scale(${w.s})`; });
  }

  let pointer = null;
  let running = false;

  function radius() {
    return Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, window.innerWidth * 0.15));
  }

  function frame() {
    const R = radius();
    const px = pointer ? pointer.x + window.scrollX : 0;
    const py = pointer ? pointer.y + window.scrollY : 0;
    const top = window.scrollY - 400, bottom = window.scrollY + window.innerHeight + 400;
    let moving = false;

    for (const w of words) {
      if (w.y < top || w.y > bottom) { if (w.s !== 1) { w.s = 1; w.el.style.transform = ""; } continue; }
      let target = 1;
      if (pointer) {
        const d = Math.hypot(w.x - px, w.y - py) / R;
        if (d < 1) { const k = 1 - d; target = 1 + PEAK * k * k * (3 - 2 * k); } // smoothstep falloff
      }
      const next = w.s + (target - w.s) * EASE;
      if (Math.abs(next - target) < 0.001) {
        if (w.s !== target) { w.s = target; w.el.style.transform = target === 1 ? "" : `scale(${target})`; }
      } else {
        w.s = next;
        w.el.style.transform = `scale(${next.toFixed(4)})`;
        moving = true;
      }
    }

    if (moving || pointer) requestAnimationFrame(frame);
    else running = false;
  }

  function kick() {
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer = { x: e.clientX, y: e.clientY };
    kick();
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => { pointer = null; kick(); });
  window.addEventListener("blur", () => { pointer = null; kick(); });
  window.addEventListener("scroll", () => { if (pointer) kick(); }, { passive: true });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();
