(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches || !window.IntersectionObserver || !Element.prototype.animate) return;
  const active = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        observer.unobserve(node);
        if (
          reduced.matches ||
          node.matches(":focus-within, :target") ||
          entry.boundingClientRect.top < 20
        )
          continue;
        const motion = node.animate(
          [
            { opacity: 0.08, transform: "translateY(18px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 880, easing: "cubic-bezier(.19,.66,.22,1)" },
        );
        active.set(node, motion);
        motion.onfinish = motion.oncancel = () => active.delete(node);
      }
    },
    { rootMargin: "0px 0px -7% 0px" },
  );
  document.querySelectorAll("[data-reveal]").forEach((node) => {
    if (node.getBoundingClientRect().top >= innerHeight) observer.observe(node);
  });
  document.addEventListener("focusin", (e) => active.get(e.target.closest("[data-reveal]"))?.finish());
  reduced.addEventListener?.("change", () => {
    if (!reduced.matches) return;
    observer.disconnect();
    active.forEach((motion) => motion.finish());
  });
})();

(() => {
  const select = (s) => document.querySelector(s),
    burger = select(".hamb"),
    nav = select("#mobile");
  function menu(open) {
    nav.hidden = !open;
    burger.setAttribute("aria-expanded", open);
  }
  burger.onclick = () => menu(nav.hidden);
  document.addEventListener("click", (e) => {
    if (!burger.contains(e.target)) menu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !nav.hidden) {
      menu(false);
      burger.focus();
    }
  });
  const dock = select(".dock");
  function position() {
    const buttons = select(".booking .actions").getBoundingClientRect();
    dock.hidden =
      (buttons.bottom > 0 && buttons.top < innerHeight - 72) ||
      select(".facts").getBoundingClientRect().bottom > 72 ||
      select("footer").getBoundingClientRect().top < innerHeight - 85;
  }
  addEventListener("scroll", position, { passive: true });
  addEventListener("resize", () => {
    position();
    if (innerWidth > 990) menu(false);
  });
  position();
  document.addEventListener("focusin", (e) => {
    if (!burger.contains(e.target) && !nav.contains(e.target) && !nav.hidden) menu(false);
  });
  document.addEventListener("toggle", position, true);
  if (window.ResizeObserver) new ResizeObserver(position).observe(document.body);
})();

(() => {
  const album = document.getElementById("patient-voices");
  const list = album.querySelector(".letters-inner"),
    letters = [...list.querySelectorAll(".letter")];
  const chooser = album.querySelector(".chooser"),
    controls = album.querySelector(".switch");
  let active = 0;
  const picks = letters.map((letter, i) => {
    const btn = document.createElement("button"),
      img = letter.querySelector(".portrait").cloneNode(false);
    img.alt = "";
    img.className = "mini";
    img.removeAttribute("loading");
    btn.type = "button";
    btn.setAttribute("aria-controls", letter.id);
    btn.setAttribute("aria-label", letter.dataset.from + "のお声を表示");
    const caption = document.createElement("span");
    caption.textContent = letter.dataset.from;
    btn.append(img, caption);
    chooser.append(btn);
    btn.addEventListener("click", () => pick(i));
    return btn;
  });
  function pick(index) {
    active = (index + letters.length) % letters.length;
    letters.forEach((letter, i) => {
      letter.inert = i !== active;
      letter.setAttribute("aria-hidden", String(i !== active));
      picks[i].setAttribute("aria-pressed", String(active === i));
    });
    album.querySelector(".count").textContent = active + 1 + " / " + letters.length;
  }
  function deep() {
    const index = letters.findIndex((item) => "#" + item.id === location.hash);
    if (index >= 0) {
      pick(index);
      requestAnimationFrame(() => album.scrollIntoView({ behavior: "instant", block: "start" }));
    }
  }
  album.classList.add("ready");
  controls.hidden = false;
  chooser.hidden = false;
  pick(0);
  deep();
  addEventListener("hashchange", deep);
  controls.querySelector(".past").onclick = () => pick(active - 1);
  controls.querySelector(".next").onclick = () => pick(active + 1);
  chooser.onkeydown = (e) => {
    const i = picks.indexOf(e.target);
    if (i < 0) return;
    const target = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: letters.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    pick(target);
    picks[active].focus({ preventScroll: true });
  };
  let start;
  list.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  list.addEventListener(
    "touchcancel",
    () => {
      start = null;
    },
    { passive: true },
  );
  list.addEventListener(
    "touchend",
    (e) => {
      if (!start || e.touches.length) return;
      let dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) pick(active + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
})();
