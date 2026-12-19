/* Mohamed Rimas: portfolio interactions (no libraries) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Loader: counts to 100, then fades ---------- */
  const loader = $("#loader"), num = $("#loaderNum");
  let n = 0;
  const tick = setInterval(() => {
    n = Math.min(100, n + Math.ceil(Math.random() * 9));
    num.textContent = n;
    if (n >= 100) { clearInterval(tick); setTimeout(() => loader.classList.add("done"), 250); }
  }, reduce ? 1 : 35);

  /* ---------- Nav: background on scroll, mobile menu ---------- */
  const nav = $("#nav"), burger = $("#burger"), links = $("#navLinks");
  addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40), { passive: true });
  burger.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  $$("a", links).forEach(a => a.addEventListener("click", () => {
    links.classList.remove("open"); burger.setAttribute("aria-expanded", false);
  }));

  /* ---------- Custom cursor that grows over work ---------- */
  const cur = $("#cursor"), curLabel = $("#cursorLabel");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener("mousemove", e => { tx = e.clientX; ty = e.clientY; });
  (function loop() {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    cur.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  })();
  const hoverLabel = (el, txt) => {
    el.addEventListener("mouseenter", () => { cur.classList.add("big"); curLabel.textContent = txt; });
    el.addEventListener("mouseleave", () => cur.classList.remove("big"));
  };
  $$(".zoomable").forEach(el => hoverLabel(el, "View"));
  $$(".drag").forEach(el => hoverLabel(el, "Drag"));
  $$("[data-cursor]").forEach(el => hoverLabel(el, el.dataset.cursor));
  hoverLabel($("#stage"), "Spin");

  // touch screens have no cursor: tell visitors to swipe instead
  if (matchMedia("(hover: none)").matches) {
    $(".hero__hint").innerHTML = '<span class="hero__hint-ic">↻</span> Swipe sideways to spin me 360°';
  }

  /* ---------- Hero prompt: typing loop (nod to the PDF cover) ---------- */
  const lines = [
    "Create a collection of works for portfolio",
    "Design a bold brand identity",
    "Animate it in After Effects",
    "Make it look premium ✨",
  ];
  const tt = $("#typeTarget");
  let li = 0, ci = 0, del = false;
  (function type() {
    const line = lines[li];
    tt.textContent = line.slice(0, ci);
    if (!del && ci < line.length) ci++;
    else if (!del) { del = true; return setTimeout(type, 1600); }
    else if (ci > 0) ci--;
    else { del = false; li = (li + 1) % lines.length; }
    setTimeout(type, del ? 25 : 55);
  })();

  /* ---------- Scroll reveal + number counters ---------- */
  const countUp = el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1400;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$("[data-count]", e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: 0.15 });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------- TOC: floating image preview follows the cursor ---------- */
  const prev = $("#tocPreview"), prevImg = $("img", prev);
  $$(".toc a").forEach(a => {
    a.addEventListener("mouseenter", () => { prevImg.src = a.dataset.img; prev.classList.add("show"); });
    a.addEventListener("mouseleave", () => prev.classList.remove("show"));
    a.addEventListener("mousemove", e => { prev.style.left = e.clientX + 40 + "px"; prev.style.top = e.clientY + "px"; });
  });

  /* ---------- 3D tilt on logo tiles ---------- */
  $$(".tilt").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 22}deg) translateZ(20px)`;
    });
    card.addEventListener("mouseleave", () => card.style.transform = "");
  });

  /* ---------- Palette: click to copy hex ---------- */
  const toast = $("#toast");
  const showToast = msg => { toast.textContent = msg; toast.classList.add("show"); setTimeout(() => toast.classList.remove("show"), 1600); };
  $$(".swatch").forEach(s => s.addEventListener("click", () => {
    navigator.clipboard?.writeText(s.dataset.hex);
    showToast(`Copied ${s.dataset.hex}`);
  }));

  /* ---------- Nav signature: the pen writes "Mohamed Rimas" on load and on hover ---------- */
  const sig = $("#navLogo");
  const writeSig = () => {
    sig.classList.remove("write", "done");
    void sig.offsetWidth;                      // restart the CSS animation
    sig.classList.add("write");
  };
  sig.addEventListener("animationend", e => { if (e.animationName === "swash") sig.classList.add("done"); });
  setTimeout(writeSig, reduce ? 0 : 1300);
  sig.addEventListener("mouseenter", writeSig);

  /* ---------- Category carousels: auto-play, arrows, dots, swipe/drag ---------- */
  $$(".cara").forEach(card => {
    const view = $(".cara__view", card), track = $(".cara__track", card), slides = $$("img", track);
    const dots = $(".cara__dots", card), count = $(".cara__count", card);
    const wait = +card.dataset.auto || 3200;
    view.style.setProperty("--t", wait + "ms");
    slides.forEach(() => dots.appendChild(document.createElement("i")));
    let i = 0, timer = 0, hover = false, seen = false;
    const go = n => {
      i = (n + slides.length) % slides.length;
      // whole pixels (not %): a fractional offset leaves a 1px sliver of the next slide
      track.style.transform = `translate3d(${-i * view.getBoundingClientRect().width}px, 0, 0)`;
      slides.forEach((s, k) => s.classList.toggle("on", k === i));
      $$("i", dots).forEach((d, k) => d.classList.toggle("on", k === i));
      count.textContent = `${i + 1}/${slides.length}`;
      schedule();
    };
    const schedule = () => {
      clearTimeout(timer); view.classList.remove("timing");
      if (reduce || hover || !seen) return;
      void view.offsetWidth; view.classList.add("timing");
      timer = setTimeout(() => go(i + 1), wait);
    };
    $(".prev", card).addEventListener("click", e => { e.stopPropagation(); go(i - 1); });
    $(".next", card).addEventListener("click", e => { e.stopPropagation(); go(i + 1); });
    card.addEventListener("mouseenter", () => { hover = true; schedule(); });
    card.addEventListener("mouseleave", () => { hover = false; schedule(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; schedule(); }, { threshold: 0.4 }).observe(view);
    // swipe / drag with the finger or mouse
    let down = false, sx = 0, dx = 0, moved = false;
    view.addEventListener("pointerdown", e => {
      if (e.target.closest(".cara__arr")) return;
      down = true; moved = false; sx = e.clientX; dx = 0; view.classList.add("dragging");
    });
    addEventListener("pointermove", e => {
      if (!down) return; dx = e.clientX - sx; if (Math.abs(dx) > 6) moved = true;
      track.style.transform = `translate3d(${-i * view.getBoundingClientRect().width + dx}px, 0, 0)`;
    });
    addEventListener("pointerup", () => {
      if (!down) return; down = false; view.classList.remove("dragging");
      go(Math.abs(dx) > view.clientWidth * 0.18 ? i - Math.sign(dx) : i);
    });
    view.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
    hoverLabel(view, "Drag");
    addEventListener("resize", () => { track.style.transition = "none"; track.style.transform = `translate3d(${-i * view.getBoundingClientRect().width}px, 0, 0)`; void track.offsetWidth; track.style.transition = ""; });
    go(0);
  });

  /* ---------- Al Brost colourway switch (logo flips, cap & box cross-fade) ---------- */
  const brand = $("#albrost"), way2 = $("#way2");
  // the second palette colour follows the colourway: white or golden yellow
  const WAY2 = { white: ["#FFFFFF", "Pure White"], yellow: ["#FFBC0D", "Golden Yellow"] };
  const setWay = way => {
    brand.dataset.way = way;
    $$(".way__btn", brand).forEach(b => b.classList.toggle("on", b.dataset.way === way));
    const [hex, label] = WAY2[way];
    way2.style.setProperty("--c", hex); way2.dataset.hex = hex;
    way2.querySelector("span").innerHTML = `${hex}<br><small>${label}</small>`;
  };
  $$(".way__btn", brand).forEach(b => b.addEventListener("click", () => setWay(b.dataset.way)));
  const flip = $(".flip", brand);
  flip.addEventListener("click", () => setWay(brand.dataset.way === "white" ? "yellow" : "white"));
  hoverLabel(flip, "Flip");

  /* ---------- 2027 calendar: flip pages upward ---------- */
  const cal = $("#cal"), pages = $$(".cal__leaf", cal), calLabel = $("#calLabel");
  let page = 0, busy = false;
  const N = 14, SPREAD = 0.75, DUR = 1500;
  pages.forEach((p, k) => p.style.zIndex = pages.length - k);
  // build a sheet of N chained strips showing one page's image
  const makeBend = src => {
    const root = document.createElement("div"); root.className = "cal__bend";
    let parent = root; const strips = [];
    for (let i = 0; i < N; i++) {
      const s = document.createElement("div"); s.className = "cal__strip";
      s.style.height = i ? "100%" : `${100 / N}%`;
      if (i) s.style.top = "100%";
      s.innerHTML = `<i class="cal__sf" style="background-image:url('${src}');background-size:100% ${N * 100}%;background-position:0 ${i / (N - 1) * 100}%"></i><i class="cal__sb"></i>`;
      parent.appendChild(s); parent = s; strips.push(s);
    }
    cal.appendChild(root);
    return { root, strips };
  };
  // p: 0 = flat page, 1 = flipped right over the top. The bottom strips move
  // first and the top ones follow, so the sheet curls instead of swinging flat.
  const pose = (strips, p) => {
    let prev = 0;
    strips.forEach((s, i) => {
      let a = p * (1 + SPREAD) - SPREAD * (1 - i / (N - 1));
      a = Math.min(1, Math.max(0, a)); a = a * a * (3 - 2 * a);
      const c = 180 * a;
      // a little give in the paper: lagging strips flex a few degrees
      const flex = Math.sin(a * Math.PI) * 6 * (i / (N - 1));
      s.style.transform = `rotateX(${c - prev + flex}deg)`;
      prev = c + flex;
      s.style.setProperty("--sh", (0.42 * Math.sin(c * Math.PI / 180)).toFixed(3));
    });
  };
  const run = (src, forward) => new Promise(done => {
    const { root, strips } = makeBend(src);
    pose(strips, forward ? 0 : 1);
    if (reduce) { root.remove(); return done(); }
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / DUR);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      pose(strips, forward ? e : 1 - e);
      root.style.opacity = forward ? Math.min(1, (1 - t) * 6) : Math.min(1, t * 6);
      if (t < 1) requestAnimationFrame(step); else { root.remove(); done(); }
    };
    requestAnimationFrame(step);
  });
  const showPage = async i => {
    if (busy) return;
    const next = (i + pages.length) % pages.length;
    if (next === page) return;
    busy = true;
    const src = k => pages[k].querySelector("img").currentSrc || pages[k].querySelector("img").src;
    if (next > page) {
      // lift the current page off: hide the flat copy, the bending sheet takes its place
      const cur = page;
      pages.forEach((p, k) => p.classList.toggle("gone", k < next && k !== cur));
      pages[cur].classList.add("gone");
      pages[next].classList.remove("under"); void pages[next].offsetWidth; pages[next].classList.add("under");
      await run(src(cur), true);
    } else {
      // coming back (or round from the end): the page curls back down onto the stack
      pages.forEach((p, k) => p.classList.toggle("gone", k < next || (k > next && k < page)));
      pages[next].classList.add("gone");
      await run(src(next), false);
    }
    pages.forEach((p, k) => p.classList.toggle("gone", k < next));
    page = next;
    calLabel.textContent = pages[page].dataset.label;
    busy = false;
  };
  calLabel.textContent = pages[0].dataset.label;
  cal.addEventListener("click", () => showPage(page + 1));
  cal.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showPage(page + 1); } });
  $("#calNext").addEventListener("click", () => showPage(page + 1));
  $("#calPrev").addEventListener("click", () => showPage(page - 1));
  hoverLabel(cal, "Flip");

  /* ---------- Scroll progress bar ---------- */
  const bar = $("#progress");
  addEventListener("scroll", () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  }, { passive: true });

  /* ---------- Magnetic "Let's connect" ---------- */
  $$(".magnetic").forEach(m => {
    m.addEventListener("mousemove", e => {
      const r = m.getBoundingClientRect();
      m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.15}px, ${(e.clientY - r.top - r.height / 2) * 0.25}px)`;
    });
    m.addEventListener("mouseleave", () => m.style.transform = "");
  });

  /* ---------- PORTFOLIO: Photoshop Free Transform ----------
     1) By itself: a cursor clicks the word, drags the top handle (taller),
        the corner (bigger / smaller) and commits.
     2) By the visitor: hover the word to see the frame, then drag a handle
        to scale (drag past the other side to flip), drag inside to move,
        double-click to flip, click + mouse wheel to zoom. Every change runs
        through a spring, so it moves like a real object, not a jump. */
  const pw = $("#pword"), pcur = $(".pw__cursor", pw), ptip = $(".pw__tip", pw);
  const ptext = $(".pw__text", pw), pbox = $(".pw__box", pw), pgap = $(".pw__gap", pw);
  const heroEl = $("#hero"), stageEl = $("#stage");
  const set = (k, v) => pw.style.setProperty(k, v);
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let runId = 0;                     // bumps when the visitor takes over: the auto timeline stops
  const tween = (ms, fn, id = runId) => new Promise(res => {
    if (reduce) { fn(1); return res(); }
    const t0 = performance.now();
    const step = now => {
      if (id !== runId) return res();
      const p = Math.min(1, (now - t0) / ms); fn(ease(p)); p < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));

  // live transform (st) springs towards the target (tg)
  const ID = { sx: 1, sy: 1, ox: .5, oy: .5, mx: 0, my: 0 };
  const st = { ...ID }, tg = { ...ID }, vel = { sx: 0, sy: 0, mx: 0, my: 0 };
  let spring = { k: .2, d: .7 };
  const nat = () => {                // the word's untransformed box on screen
    const pr = pw.getBoundingClientRect();
    return { l: pr.left + ptext.offsetLeft - st.mx, t: pr.top + ptext.offsetTop - st.my, w: ptext.offsetWidth, h: ptext.offsetHeight };
  };
  const readout = (sx, sy) => `W: ${Math.round(sx * 100)}%   H: ${Math.round(sy * 100)}%`;
  const opts = document.createElement("div");
  opts.className = "pw__opts";
  opts.innerHTML = '<b></b><i></i><button data-a="zo" title="Smaller" aria-label="Make smaller">−</button><button data-a="zi" title="Bigger" aria-label="Make bigger">+</button><i></i><button data-a="fh" title="Flip horizontal">↔ Flip H</button><button data-a="fv" title="Flip vertical">↕ Flip V</button><button data-a="rs" title="Reset size">⟲ Reset</button><i></i><button class="ok" data-a="ok" title="Done (Enter)">✓ Done</button>';
  heroEl.appendChild(opts);
  // a visible way in: the chip selects the word and shows the tools (mouse or touch)
  const editChip = document.createElement("button");
  editChip.className = "pw__chip"; editChip.type = "button";
  editChip.innerHTML = '<span>✥</span> Edit PORTFOLIO <small>move · resize · flip</small>';
  heroEl.appendChild(editChip);
  const hint = document.createElement("p");
  hint.className = "pw__hint";
  hint.textContent = matchMedia("(hover: none)").matches
    ? "Drag the word to move it · drag a corner to resize · use − + and Flip above"
    : "Drag inside to move · drag a handle to resize · drag past the edge to flip · scroll to zoom";
  heroEl.appendChild(hint);
  const apply = () => {
    set("--sx", st.sx); set("--sy", st.sy); set("--ox", st.ox); set("--oy", st.oy);
    set("--mx", st.mx.toFixed(2) + "px"); set("--my", st.my.toFixed(2) + "px");
    // the frame hugs the transformed word (works for flipped / negative scale too)
    const pr = pw.getBoundingClientRect(), r = ptext.getBoundingClientRect(), hr = heroEl.getBoundingClientRect();
    Object.assign(pbox.style, { left: r.left - pr.left - 10 + "px", top: r.top - pr.top - 10 + "px", width: r.width + 20 + "px", height: r.height + 20 + "px" });
    opts.style.left = r.left + r.width / 2 - hr.left + "px";
    // phones: the bar sits under the word and its hint, clear of the top menu
    opts.style.top = innerWidth < 600 ? r.bottom - hr.top + 112 + "px" : Math.max(64, r.top - hr.top - 22) + "px";
    hint.style.top = r.bottom - hr.top + 26 + "px";
    if (typeof editChip !== "undefined") { editChip.style.left = (r.left + r.right) / 2 - hr.left + "px"; editChip.style.top = r.bottom - hr.top + 14 + "px"; }
    $("b", opts).textContent = readout(st.sx, st.sy);
  };
  // one loop drives the spring; it idles when everything has settled
  let looping = false;
  const loop = () => {
    let moving = false;
    for (const k of ["sx", "sy", "mx", "my"]) {
      vel[k] = (vel[k] + (tg[k] - st[k]) * spring.k) * spring.d;
      st[k] += vel[k];
      if (Math.abs(tg[k] - st[k]) > (k[0] === "m" ? .05 : .0005) || Math.abs(vel[k]) > .0005) moving = true;
      else { st[k] = tg[k]; vel[k] = 0; }
    }
    apply();
    looping = moving; if (moving) requestAnimationFrame(loop);
  };
  const kick = () => { if (!looping) { looping = true; requestAnimationFrame(loop); } };
  // move the pivot without the word jumping: shift the offset to compensate
  const setOrigin = (ox, oy) => {
    const n = nat();
    for (const o of [st, tg]) {
      o.mx += n.w * (o.ox - ox) * (1 - o.sx);
      o.my += n.h * (o.oy - oy) * (1 - o.sy);
      o.ox = ox; o.oy = oy;
    }
    apply();
  };
  // set the scale instantly (used by the self-playing timeline)
  const jump = (o) => { Object.assign(st, o); Object.assign(tg, o); apply(); };

  /* --- 1) the self-playing demo --- */
  const W = () => pw.offsetWidth, Hh = () => pw.offsetHeight;
  let pcx = 115, pcy = 140;
  const placeCur = (x, y) => { pcx = x; pcy = y; pcur.classList.toggle("flip", x > 72); pcur.style.transform = `translate(${x / 100 * W()}px, ${y / 100 * Hh()}px)`; };
  const handle = cls => { $$(".pw__box .h", pw).forEach(h => h.classList.toggle("on", h.classList.contains(cls))); };
  async function playWord() {
    const id = ++runId, alive = () => id === runId;
    const T = (ms, fn) => tween(ms, fn, id);
    const moveCur = (x1, y1, ms) => { const x0 = pcx, y0 = pcy; return T(ms, p => placeCur(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p)); };
    const drag = (sx0, sy0, sx1, sy1, ox, oy, hx, hy, ms) => {
      jump({ ox, oy, mx: 0, my: 0 });
      return T(ms, p => {
        const sx = sx0 + (sx1 - sx0) * p, sy = sy0 + (sy1 - sy0) * p;
        jump({ sx, sy }); ptip.textContent = readout(sx, sy);
        placeCur((ox + (hx - ox) * sx) * 100, (oy + (hy - oy) * sy) * 100);
      });
    };
    jump({ ...ID }); set("--bo", 0); set("--co", 1);
    pcur.className = "pw__cursor"; ptip.textContent = "Move Tool"; handle("none");
    placeCur(115, 140);
    await moveCur(56, 42, 750); if (!alive()) return;              // glide onto the word
    pcur.classList.add("press"); await wait(140); if (!alive()) return;
    await T(220, p => set("--bo", p)); if (!alive()) return;       // click: selection + handles appear
    pcur.classList.remove("press");
    ptip.textContent = "Free Transform  (Ctrl+T)"; await wait(420); if (!alive()) return;
    // top-middle handle: pull up = taller, then back down
    pcur.classList.add("ns"); await moveCur(50, 0, 520); if (!alive()) return; handle("tm");
    pcur.classList.add("press");
    await drag(1, 1, 1, 1.3, .5, 1, .5, 0, 850); if (!alive()) return; await wait(260); if (!alive()) return;
    await drag(1, 1.3, 1, 1, .5, 1, .5, 0, 650); if (!alive()) return;
    pcur.classList.remove("press", "ns"); handle("none");
    // bottom-right corner: bigger, smaller, back
    pcur.classList.add("diag"); await moveCur(100, 100, 480); if (!alive()) return; handle("br");
    pcur.classList.add("press");
    const big = innerWidth < 760 ? 1.06 : 1.14;      // phones have less room to grow
    await drag(1, 1, big, big, 0, 0, 1, 1, 750); if (!alive()) return; await wait(200); if (!alive()) return;
    await drag(big, big, 0.88, 0.88, 0, 0, 1, 1, 800); if (!alive()) return; await wait(200); if (!alive()) return;
    await drag(0.88, 0.88, 1, 1, 0, 0, 1, 1, 600); if (!alive()) return;
    jump({ ox: .5, oy: .5 });
    pcur.classList.remove("press", "diag"); handle("none");
    // commit with Enter: a flash of lightning round the frame
    ptip.textContent = "✓ Commit Transform (Enter)";
    pw.classList.add("zap", "flash"); await wait(380); pw.classList.remove("zap", "flash"); if (!alive()) return;
    await wait(500); if (!alive()) return;
    await moveCur(130, -40, 650);
    set("--co", 0);
  }
  // electric jitter on the frame: re-seed the turbulence a few times a second
  const zapT = $("#zapT");
  setInterval(() => zapT.setAttribute("seed", Math.floor(Math.random() * 999)), 90);
  // random lightning strikes along the border after the intro
  setInterval(() => {
    if (getComputedStyle(pw).getPropertyValue("--bo").trim() === "0" || reduce || dragOp) return;
    pw.classList.add("zap"); setTimeout(() => pw.classList.remove("zap"), 140 + Math.random() * 220);
  }, 2600);
  let playing = false, lastPlay = 0, lastTouch = 0;
  const replay = async () => {
    if (playing) return;
    playing = true; lastPlay = Date.now();
    await playWord();
    playing = false;
  };
  setTimeout(replay, reduce ? 0 : 1500);
  // replays by itself every ~14s, unless the visitor has been playing with it
  if (!reduce) setInterval(() => {
    if (scrollY < innerHeight * 0.6 && Date.now() - lastPlay > 14000 && Date.now() - lastTouch > 20000 && !selected) replay();
  }, 2000);

  /* --- 2) the visitor's own Free Transform --- */
  let selected = false, dragOp = null, hoverWord = false, resetT;
  const takeOver = () => {
    lastTouch = Date.now();
    if (playing) { runId++; playing = false; }
    set("--co", 0); set("--bo", 1); pcur.className = "pw__cursor"; handle("none");
    clearTimeout(resetT);
  };
  const scheduleReset = () => { clearTimeout(resetT); resetT = setTimeout(() => { if (!dragOp && !selected) resetWord(); }, 9000); };
  const resetWord = () => {
    setOrigin(.5, .5);
    spring = { k: .09, d: .78 };                                  // soft, springy return
    Object.assign(tg, { sx: 1, sy: 1, mx: 0, my: 0 }); kick();
  };
  const select = on => {
    selected = on; opts.classList.toggle("show", on); pw.classList.toggle("edit", on);
    heroEl.classList.toggle("pw-editing", on);            // touch: no page scroll while editing
    editChip.classList.toggle("hide", on); hint.classList.toggle("show", on);
    if (on) { takeOver(); apply(); } else scheduleReset();
  };
  const H8 = { tl: [0, 0], tm: [.5, 0], tr: [1, 0], ml: [0, .5], mr: [1, .5], bl: [0, 1], bm: [.5, 1], br: [1, 1] };
  // where a handle (given in the word's own 0..1 space) sits on screen right now
  const hpos = (u, v, o = tg) => {
    const n = nat();
    return [n.l + o.mx + n.w * (o.ox * (1 - o.sx) + u * o.sx), n.t + o.my + n.h * (o.oy * (1 - o.sy) + v * o.sy)];
  };
  const inRect = (r, x, y, pad = 0) => x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
  const hitTest = (x, y) => {
    const tol = matchMedia("(hover: none)").matches ? 26 : 14;
    if (pw.style.getPropertyValue("--bo") === "1" || selected || hoverWord) {
      for (const [k, [u, v]] of Object.entries(H8)) {
        const [hx, hy] = hpos(u, v, st);
        if (Math.abs(x - hx) < tol && Math.abs(y - hy) < tol) return { k, u, v, hx, hy };
      }
    }
    const r = ptext.getBoundingClientRect();
    if (!inRect(r, x, y)) return null;
    if (inRect(pgap.getBoundingClientRect(), x, y)) return null;   // that's him, not the word
    return { k: "move" };
  };
  const cursorFor = h => {
    if (!h) return "";
    if (h.k === "move") return "move";
    if (h.k === "tm" || h.k === "bm") return "ns-resize";
    if (h.k === "ml" || h.k === "mr") return "ew-resize";
    // corners: which diagonal depends on where the handle sits now (flips swap them)
    const [cx0, cy0] = hpos(.5, .5, st);
    return (h.hx - cx0) * (h.hy - cy0) > 0 ? "nwse-resize" : "nesw-resize";
  };
  heroEl.addEventListener("pointermove", e => {
    if (dragOp) return;
    const h = hitTest(e.clientX, e.clientY);
    stageEl.style.cursor = cursorFor(h);
    const over = !!h;
    if (over && !hoverWord) {
      cur.classList.remove("big");                                // no "Spin" bubble over the word
      takeOver(); pw.classList.add("hot"); hint.classList.add("show");
      if (!selected) { set("--bo", 1); apply(); }
    }
    if (!over && hoverWord) { cur.classList.add("big"); curLabel.textContent = "Spin"; pw.classList.remove("hot"); hint.classList.remove("show"); }
    hoverWord = over;
  });
  heroEl.addEventListener("mouseleave", () => { hoverWord = false; pw.classList.remove("hot"); hint.classList.remove("show"); stageEl.style.cursor = ""; });
  // capture phase: runs before the 3D stage's own drag-to-spin, and stops it
  heroEl.addEventListener("pointerdown", e => {
    if (opts.contains(e.target)) return;
    const h = hitTest(e.clientX, e.clientY);
    if (!h) { if (selected) select(false); return; }
    e.stopPropagation(); e.preventDefault();
    if (!selected) select(true); else takeOver();
    spring = { k: .32, d: .62 };                                    // tight while the hand is on it
    if (h.k === "move") {
      dragOp = { k: "move", x0: e.clientX, y0: e.clientY, mx0: tg.mx, my0: tg.my };
    } else {
      setOrigin(1 - h.u, 1 - h.v);                                  // pivot = the opposite side
      const [hx, hy] = hpos(h.u, h.v);
      dragOp = { ...h, gx: e.clientX - hx, gy: e.clientY - hy, ar: tg.sy / tg.sx };
      handle(h.k);
    }
    pw.classList.add("hot");
  }, true);
  addEventListener("pointermove", e => {
    if (!dragOp) return;
    const n = nat();
    if (dragOp.k === "move") {
      tg.mx = Math.max(-n.w * .6, Math.min(n.w * .6, dragOp.mx0 + e.clientX - dragOp.x0));
      tg.my = Math.max(-n.h * 1.5, Math.min(n.h * 1.5, dragOp.my0 + e.clientY - dragOp.y0));
    } else {
      const { u, v } = dragOp, px = e.clientX - dragOp.gx, py = e.clientY - dragOp.gy;
      const lim = s => Math.sign(s || 1) * Math.min(1.8, Math.abs(s));
      let sx = tg.sx, sy = tg.sy;
      if (u !== .5) sx = lim((px - n.l - tg.mx - n.w * tg.ox) / (n.w * (u - tg.ox)) );
      if (v !== .5) sy = lim((py - n.t - tg.my - n.h * tg.oy) / (n.h * (v - tg.oy)));
      // corners keep the proportions (like Photoshop); hold Shift for free scaling
      if (u !== .5 && v !== .5 && !e.shiftKey) {
        const s = (sx + sy / dragOp.ar) / 2;
        sx = lim(s); sy = lim(s * dragOp.ar);
      }
      tg.sx = sx; tg.sy = sy;
    }
    kick();
  });
  const endDrag = () => {
    if (!dragOp) return;
    dragOp = null; handle("none"); lastTouch = Date.now();
    spring = { k: .2, d: .7 };
    if (!hoverWord) pw.classList.remove("hot");
  };
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);
  // double-click flips it left-right (the spring turns it like a card)
  heroEl.addEventListener("dblclick", e => {
    if (!hitTest(e.clientX, e.clientY)) return;
    flipWord("x");
  });
  const flipWord = ax => {
    takeOver(); setOrigin(.5, .5); spring = { k: .12, d: .74 };
    if (ax === "x") tg.sx = -tg.sx; else tg.sy = -tg.sy;
    kick(); scheduleReset();
  };
  // mouse wheel zooms, but only once the word is selected (so the page still scrolls)
  heroEl.addEventListener("wheel", e => {
    if (!selected || !hitTest(e.clientX, e.clientY)) return;
    e.preventDefault(); takeOver(); setOrigin(.5, .5); spring = { k: .2, d: .7 };
    const k = Math.exp(-e.deltaY * .0015);
    const mag = Math.abs(tg.sx) * k;
    if (mag < .25 || mag > 1.8) return;
    tg.sx *= k; tg.sy *= k; kick();
  }, { passive: false });
  opts.addEventListener("click", e => {
    const a = e.target.closest("button")?.dataset.a; if (!a) return;
    if (a === "fh") flipWord("x");
    if (a === "fv") flipWord("y");
    if (a === "rs") resetWord();
    if (a === "zi" || a === "zo") {
      takeOver(); setOrigin(.5, .5); spring = { k: .14, d: .72 };
      const k = a === "zi" ? 1.15 : 1 / 1.15, mag = Math.abs(tg.sx) * k;
      if (mag >= .25 && mag <= 1.8) { tg.sx *= k; tg.sy *= k; kick(); }
    }
    if (a === "ok") commit();
  });
  const commit = () => {
    pw.classList.add("zap", "flash"); setTimeout(() => pw.classList.remove("zap", "flash"), 380);
    select(false);
  };
  addEventListener("keydown", e => {
    if (!selected) return;
    if (e.key === "Enter") commit();
    if (e.key === "Escape") { resetWord(); select(false); }
  });
  editChip.addEventListener("click", e => { e.stopPropagation(); select(true); });
  addEventListener("resize", apply);
  apply();

  /* ---------- About: typing role line ---------- */
  const roles = ["Graphic Designer", "Brand Identity Designer", "Motion Graphics Artist", "Video Editor", "Creative Director"];
  const rt = $("#roleType");
  let ri = 0, rc = 0, rdel = false;
  (function typeRole() {
    const w = roles[ri]; rt.textContent = w.slice(0, rc);
    if (!rdel && rc < w.length) rc++;
    else if (!rdel) { rdel = true; return setTimeout(typeRole, 1500); }
    else if (rc > 0) rc--;
    else { rdel = false; ri = (ri + 1) % roles.length; }
    setTimeout(typeRole, rdel ? 30 : 70);
  })();

  /* ---------- Instagram mockup: tap icon → app opens → profile → posts drop in ---------- */
  const ig = $("#ig"), phone = $("#phone");
  const openIg = async () => {
    if (phone.classList.contains("open") || phone.classList.contains("opening")) return;
    phone.classList.add("opening");
    await wait(700);
    phone.classList.add("open"); phone.classList.remove("opening");
  };
  $("#igIcon").addEventListener("click", e => { e.stopPropagation(); openIg(); });
  $("#home").addEventListener("click", openIg);
  $("#igReplay").addEventListener("click", () => {
    phone.classList.remove("open", "opening");
    setWayIg("mobile");
  });
  const setWayIg = mode => {
    ig.dataset.mode = mode;
    $$(".ig__toggle .way__btn").forEach(b => b.classList.toggle("on", b.dataset.mode === mode));
  };
  $$(".ig__toggle .way__btn").forEach(b => b.addEventListener("click", () => setWayIg(b.dataset.mode)));
  hoverLabel($("#home"), "Tap");

  /* ---------- Instagram accounts: one data list fills both the phone and the desktop page ---------- */
  const W_ = "assets/img/work/";
  const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-label="Verified"><path fill="#0095f6" d="M12 1.5l2.6 1.9 3.2-.2 1 3.1 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3.1-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3.1-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3.1 3.2.2z"/><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l2.8 2.8 5.6-5.8"/></svg>';
  const PROFILES = {
    roots: {
      handle: "roots_srilanka", avatar: "roots-avatar.webp", name: "ROOTS",
      bio: "Freshly squeezed juices, smoothies &amp; ice cream sundaes 🍹",
      nums: [["6", "posts"], ["Fresh", "juices"], ["LK", "Sri Lanka"]],
      posts: [["roots-1", "'Summer is Here'"], ["roots-2", "four flavours"], ["roots-3", "'It's Fruit Madness'"], ["roots-4", "watermelon juice"], ["roots-5", "mango juice"], ["roots-6", "coconut juice"]],
    },
    agc: {
      handle: "agc.lk", verified: true, avatar: "agc-avatar.webp", name: "The Concept Store · Asian Group of Companies",
      bio: "Sofas, chairs, décor &amp; artificial plants 🛋️🌿",
      nums: [["8", "posts"], ["Sofa", "&amp; chairs"], ["Plants", "&amp; décor"]],
      posts: [["concept-2", "Cozy Tub Chair sale"], ["concept-3", "Mid-Century Chair sale"], ["plant-1", "green artificial plant"], ["concept-4", "Vintage Accent Arm Chair"], ["plant-2", "white wavy pot"], ["concept-1", "Button Tufted Armchair"], ["plant-3", "leafy artificial plant"], ["plant-4", "lavender artificial plant"]],
    },
    albrost: {
      handle: "albrost", avatar: "albrost-logo-white.webp", name: "AL BROST",
      bio: "Broasted chicken · burgers · shawarma · fried rice 🔥🍗",
      nums: [["9", "posts"], ["Hot", "&amp; fresh"], ["2027", "calendar"]],
      posts: [["albrost-store", "storefront"], ["albrost-cal-1", "broasted chicken"], ["albrost-box-2", "burger boxes"], ["albrost-cap-2", "staff cap"], ["albrost-cal-2", "burger"], ["albrost-board", "logo system"], ["albrost-cal-3", "shawarma"], ["albrost-box", "yellow boxes"], ["albrost-cal-4", "fried rice"]],
    },
  };
  const fill = (root, p) => {
    const f = k => $$(`[data-f="${k}"]`, root);
    f("handle").forEach(el => el.innerHTML = p.handle + (p.verified ? " " + TICK : ""));
    f("avatar").forEach(el => { el.src = W_ + p.avatar; el.alt = p.name + " logo"; });
    f("bio").forEach(el => el.innerHTML = `<b>${p.name}</b><br>${p.bio}`);
    f("url").forEach(el => el.textContent = "instagram.com/" + p.handle);
    f("nums").forEach(el => el.innerHTML = p.nums.map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join(""));
    f("grid").forEach(el => el.innerHTML = p.posts.map(([img, alt], i) =>
      `<img class="zoomable" src="${W_}${img}.webp" alt="${p.name} post: ${alt}" style="--i:${i}" decoding="async">`).join(""));
  };
  const setAcc = async key => {
    $$(".ig__acc .way__btn").forEach(b => b.classList.toggle("on", b.dataset.acc === key));
    fill($("#prof"), PROFILES[key]);
    fill($(".browser"), PROFILES[key]);
    // replay the opening so each account gets its own "tap → app opens" moment
    if (phone.classList.contains("open")) {
      phone.classList.remove("open", "opening");
      await wait(350);
      openIg();
    }
  };
  $$(".ig__acc .way__btn").forEach(b => b.addEventListener("click", () => setAcc(b.dataset.acc)));
  setAcc("roots");

  /* ---------- 3D phone: metal band for thickness + hover tilt + drag to spin 360° ---------- */
  const pBody = $("#phoneBody");
  if (pBody) {
    const PW = 300, PH = 620, R = 52, T = 30;
    // outline of the phone, clockwise; each straight piece becomes one strip of the band
    const pts = [];
    const arc = (cx, cy, a0, a1) => { for (let k = 0; k <= 8; k++) { const a = (a0 + (a1 - a0) * k / 8) * Math.PI / 180; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
    arc(PW - R, R, -90, 0); arc(PW - R, PH - R, 0, 90); arc(R, PH - R, 90, 180); arc(R, R, 180, 270);
    const strip = (x0, y0, x1, y1, cls, h, out) => {
      const L = Math.hypot(x1 - x0, y1 - y0) + 0.8, th = Math.atan2(y1 - y0, x1 - x0);
      // outward normal of a clockwise outline: light comes from the upper left
      const nx = Math.sin(th), ny = -Math.cos(th);
      const lgt = Math.max(0, nx * -0.55 + ny * -0.83);
      const l = 0.35 + 0.65 * lgt;
      const s = document.createElement("i");
      s.className = cls;
      s.style.width = L + "px"; s.style.height = h + "px"; s.style.marginTop = -h / 2 + "px";
      s.style.background = `linear-gradient(180deg, hsl(216 32% ${16 + 26 * l}%), hsl(214 34% ${36 + 44 * l}%) 48%, hsl(216 30% ${20 + 30 * l}%) 54%, hsl(218 28% ${10 + 20 * l}%))`;
      const mx = (x0 + x1) / 2 + nx * out, my = (y0 + y1) / 2 + ny * out;
      s.style.transform = `translate(${mx - L / 2}px, ${my}px) rotateZ(${th}rad) rotateX(90deg)`;
      pBody.appendChild(s);
    };
    for (let k = 0; k < pts.length; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[(k + 1) % pts.length];
      strip(x0, y0, x1, y1, "phone__band", T, 0);
    }
    // side keys: action + volume on the left, power on the right (the left edge runs upward)
    [[0, 150, 0, 120], [0, 235, 0, 178], [0, 312, 0, 252]].forEach(([a, b, c, d]) => strip(a, b, c, d, "phone__key", T * .42, 2.2));
    strip(PW, 190, PW, 285, "phone__key", T * .42, 2.2);
    strip(PW, 372, PW, 432, "phone__key", T * .36, 1.4);   // camera-control button

    const phoneEl = $("#phone");
    phoneEl.insertAdjacentHTML("beforeend", '<p class="phone__hint">↻ <b>Drag</b> the phone to spin it 360°</p>');
    const BASE = -14;
    let ry = BASE, rx = 3, vy = 0, spinY = 0, tY = BASE, tX = 3, pdown = false, px0 = 0, plast = 0, pmoved = false, lastTouch = 0, onScreen = false;
    pBody.addEventListener("pointerdown", e => { pdown = true; pmoved = false; px0 = plast = e.clientX; vy = 0; lastTouch = performance.now(); });
    addEventListener("pointermove", e => {
      const r = pBody.getBoundingClientRect();
      if (pdown) {
        const dx = e.clientX - plast; plast = e.clientX;
        if (Math.abs(e.clientX - px0) > 6) { pmoved = true; pBody.classList.add("drag"); }
        vy = dx * 0.55; spinY += vy; lastTouch = performance.now();
      } else if (e.pointerType === "mouse" && onScreen) {
        // hover: the phone leans towards the cursor
        const cxp = (e.clientX - (r.left + r.width / 2)) / innerWidth, cyp = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        tY = BASE + cxp * 40; tX = 3 - cyp * 14;
      }
    });
    addEventListener("pointerup", () => { if (!pdown) return; pdown = false; pBody.classList.remove("drag"); lastTouch = performance.now(); });
    // a drag is not a tap: stop the click reaching the Instagram icon
    pBody.addEventListener("click", e => { if (pmoved) { e.stopPropagation(); e.preventDefault(); pmoved = false; } }, true);
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(phoneEl);
    (function spinLoop(now) {
      requestAnimationFrame(spinLoop);
      if (!onScreen) return;
      if (!pdown) {
        spinY += vy; vy *= 0.93;
        // after a moment of rest, glide back to face the viewer (nearest full turn)
        if (now - lastTouch > 2200 && Math.abs(vy) < 0.05) spinY += (Math.round(spinY / 360) * 360 - spinY) * 0.05;
      }
      ry += (tY + spinY - ry) * 0.12; rx += (tX - rx) * 0.08;
      const fy = reduce ? 0 : Math.sin(now / 1100) * 8;
      const rad = ry * Math.PI / 180;
      pBody.style.setProperty("--ry", ry.toFixed(2) + "deg");
      pBody.style.setProperty("--rx", rx.toFixed(2) + "deg");
      pBody.style.setProperty("--fy", fy.toFixed(1) + "px");
      pBody.style.setProperty("--gl", (50 - Math.sin(rad) * 70).toFixed(1) + "%");
      phoneEl.style.setProperty("--sw", (0.25 + 0.75 * Math.abs(Math.cos(rad))).toFixed(3));
    })(performance.now());
  }

  /* ---------- VIVID VISION story player: scenes auto-advance like stories ---------- */
  const story = $("#storyStage");
  if (story) {
    const scenes = $$(".scene", story), barsEl = $(".story__bars", story);
    const statB = $(".story__stat b", story), statS = $(".story__stat small", story);
    const playBtn = $(".story__play", story);
    const SCENE = 5000;
    scenes.forEach(() => barsEl.insertAdjacentHTML("beforeend", "<i><b></b></i>"));
    const bars = $$(".story__bars b", story);
    let cur = -1, elapsed = 0, last = performance.now(), paused = false, inView = false, started = false, token = 0;
    const show = n => {
      cur = (n + scenes.length) % scenes.length;
      elapsed = 0;
      scenes.forEach((s, k) => s.classList.toggle("on", k === cur));
      bars.forEach((b, k) => b.style.setProperty("--p", k < cur ? 1 : 0));
      // big number counts up for each scene
      const end = +scenes[cur].dataset.stat, s0 = performance.now(), my = ++token;
      statS.innerHTML = scenes[cur].dataset.unit;
      const count = now => {
        if (my !== token) return;
        const p = Math.min(1, (now - s0) / 1200);
        statB.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    };
    // the clock only runs while the story is on screen and not paused
    (function tickStory(now) {
      const dt = Math.min(100, now - last); last = now;
      if (started && !paused && inView) {
        elapsed += dt;
        bars[cur].style.setProperty("--p", Math.min(1, elapsed / SCENE));
        if (elapsed >= SCENE) show(cur + 1);
      }
      requestAnimationFrame(tickStory);
    })(performance.now());
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView && !started) { started = true; show(0); }
    }, { threshold: 0.5 }).observe(story);
    $(".story__tap.next", story).addEventListener("click", () => show(cur + 1));
    $(".story__tap.prev", story).addEventListener("click", () => show(cur - 1));
    playBtn.addEventListener("click", () => {
      paused = !paused;
      playBtn.textContent = paused ? "▶" : "❚❚";
      playBtn.setAttribute("aria-label", paused ? "Play story" : "Pause story");
    });
    hoverLabel($(".story__tap.next", story), "Next");
    hoverLabel($(".story__tap.prev", story), "Back");
    if (reduce) { paused = true; playBtn.textContent = "▶"; }
  }

  /* ---------- Chapter headings: the marquee selection plays once when each scrolls into view ---------- */
  $$(".chapter__title.sel").forEach(h => {
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      setTimeout(() => { h.classList.add("hot"); setTimeout(() => h.classList.remove("hot"), 1800); }, 300);
    }, { threshold: 0.8 }).observe(h);
  });
  /* ---------- AL BROST: split into letters so each can catch fire in turn ---------- */
  $$(".brand__name--fx").forEach(el => {
    el.innerHTML = [...el.textContent].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join("");
  });

  /* ---------- Thank-you signature: writes on reveal, rewrites on hover ---------- */
  const tsig = $(".thanks__sig");
  if (tsig) {
    const writeT = () => {
      if (tsig.classList.contains("write") && !tsig.classList.contains("done")) return;
      tsig.classList.remove("write", "done"); void tsig.offsetWidth; tsig.classList.add("write");
    };
    tsig.addEventListener("animationend", e => { if (e.animationName === "swash") tsig.classList.add("done"); });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { writeT(); o.disconnect(); } }, { threshold: 0.6 }).observe(tsig);
    tsig.addEventListener("mouseenter", writeT);
    tsig.addEventListener("click", writeT);
    hoverLabel(tsig, "Sign");
  }

  /* ---------- Brand case studies ----------
     Click a logo marked "Case study": a full-screen brand book opens from the
     tile (a circle wipe), with the story, palette, type, and every mockup and
     poster in its own section. All content lives in CASES below. */
  const WK = "assets/img/work/", CS = "assets/img/case/";
  const CASES = {
    roasted: {
      name: "ROASTED N BROASTED", kicker: "Menu design · Restaurant", logo: WK + "logo-roasted.webp", acc: "#E0352F", acc2: "#F4C21B",
      intro: "A 12-page bilingual (English and Arabic) menu for Roasted N Broasted, a broasted-chicken restaurant on Jassim Bin Hamad Street, Al Markhiya, Doha. Dark charcoal pages let the food photos glow, while the red, orange and yellow sweep at the top of every page carries the brand from the cover to the QR code on the back.",
      facts: [["Industry", "Restaurant · broasted chicken"], ["Scope", "Logo · 12-page menu · bilingual layout"], ["Tools", "Illustrator · Photoshop"]],
      palette: [["#1A2426", "Charcoal"], ["#E0352F", "Broast Red"], ["#F07A32", "Ember Orange"], ["#F4C21B", "Golden Yellow"], ["#F2F2F2", "Paper White"]],
      type: [
        { s: "FAMILY MEAL", cls: "t-display", role: "Section titles", d: "Heavy capitals paired with a script word make each menu section easy to spot." },
        { s: "Roasted", cls: "t-script", role: "Accent", d: "A hand-lettered script adds warmth above every category name." },
        { s: "وجبة عائلية", cls: "t-body", role: "Arabic", d: "Each title and dish name sits in Arabic beside the English, for every guest in Qatar." },
      ],
      sections: [
        { t: "Logo", items: [[WK + "logo-roasted.webp", "Roasted N Broasted logo", "logo"]] },
        { t: "Menu · cover & back", items: [[CS + "roasted/menu-1.webp", "Front cover"], [CS + "roasted/menu-12.webp", "Back cover with QR code"]] },
        { t: "Menu · inside pages", note: "Tap a page to read it large; use the arrows to turn the pages.", items: [
          ["menu-2", "Roasted baby chicken"], ["menu-3", "Broasted meal"], ["menu-4", "Strips meal"], ["menu-5", "Family meal"], ["menu-6", "Special wraps, kids & platter meals"],
          ["menu-7", "Fresh salads"], ["menu-8", "Starters"], ["menu-9", "Extras & sauces"], ["menu-10", "Mojito & fresh juice"], ["menu-11", "Desserts & cold drinks"],
        ].map(([f, c]) => [CS + `roasted/${f}.webp`, c]) },
      ],
    },    albrost: {
      name: "AL BROST", kicker: "Brand identity · Restaurant", logo: WK + "albrost-logo-white.webp", acc: "#DB0007", acc2: "#FFBC0D",
      intro: "Full identity for a broasted-chicken and fast-food restaurant: a flaming rooster mark in two colourways, storefront signage, staff caps, burger boxes and a 2027 promotional wall calendar. Fire red and golden yellow make the brand feel hot, fast and hungry.",
      facts: [["Industry", "Fast food · broasted chicken"], ["Scope", "Logo · colourways · packaging · uniform · signage · print"], ["Tools", "Illustrator · Photoshop"]],
      palette: [["#DB0007", "Fire Red"], ["#FFBC0D", "Golden Yellow"], ["#FFFFFF", "Pure White"]],
      type: [
        { s: "AL BROST", cls: "t-display", role: "Headlines", d: "Heavy condensed capitals: loud, fast and readable from across the street." },
        { s: "Hot & crispy", cls: "t-script", role: "Accent", d: "A brush-script touch for offers and taglines, so the menu feels friendly." },
        { s: "Order now · 24/7", cls: "t-body", role: "Info text", d: "A clean sans for prices, addresses and the hotline." },
      ],
      sections: [
        { t: "Logo & colourways", items: [[WK + "albrost-logo-white.webp", "Red & white logo"], [WK + "albrost-logo-yellow.webp", "Red & yellow logo"], [WK + "albrost-board.webp", "The logo system on brand colours", "wide"]] },
        { t: "Mockups", items: [[WK + "albrost-store.webp", "Storefront at dusk", "wide"], [WK + "albrost-cap-2.webp", "Staff cap & apron · red & white"], [WK + "albrost-cap.webp", "Staff cap & apron · red & yellow"], [WK + "albrost-box-2.webp", "Burger boxes · white logo"], [WK + "albrost-box.webp", "Burger boxes · yellow logo"]] },
        { t: "Print · 2027 calendar", items: [[WK + "albrost-cal-1.webp", "January to March"], [WK + "albrost-cal-2.webp", "April to June"], [WK + "albrost-cal-3.webp", "July to September"], [WK + "albrost-cal-4.webp", "October to December"]] },
        { t: "More food & restaurant work", note: "Posters and a 2026 calendar made for other food brands.", items: [[CS + "albrost/firey-grilled.webp", "Cheese burger poster"], [CS + "albrost/chicasa-crispy.webp", "Chicasa · fried chicken ad"], [CS + "albrost/burger-offer.webp", "Burger offer poster"], [CS + "albrost/efc-cal-1.webp", "EFC 2026 calendar · Jan to Mar"], [CS + "albrost/efc-cal-2.webp", "EFC 2026 calendar · Apr to Jun"], [CS + "albrost/efc-cal-3.webp", "EFC 2026 calendar · Jul to Sep"], [CS + "albrost/efc-cal-4.webp", "EFC 2026 calendar · Oct to Dec"]] },
      ],
    },
    besmart: {
      name: "BE SMART GYM", kicker: "Brand identity · Fitness club", logo: CS + "besmart/logo.webp", acc: "#D3B010", acc2: "#CB1418",
      intro: "Identity for a fitness club on Main Street, Nintavur: a flexing-athlete mark in champion gold and black, carried onto a 2K25 team jersey, a street billboard and the shop-front banner.",
      facts: [["Industry", "Fitness · gym"], ["Scope", "Logo · apparel · billboard · signage"], ["Tools", "Illustrator · Photoshop"]],
      palette: [["#D3B010", "Champion Gold"], ["#111111", "Iron Black"], ["#CB1418", "Power Red"], ["#FFFFFF", "White"]],
      type: [
        { s: "BE SMART", cls: "t-display", role: "Headlines", d: "Bold, wide capitals with a strong outline: they feel strong, like the members." },
        { s: "FITNESS CLUB", cls: "t-wide", role: "Sub-line", d: "Spaced-out capitals give the name a calm, premium base." },
        { s: "Be stronger than your excuse", cls: "t-body", role: "Taglines", d: "Simple sans for slogans and contact details." },
      ],
      sections: [
        { t: "Logo", items: [[CS + "besmart/logo.webp", "Be Smart Gym logo", "logo"]] },
        { t: "Apparel · 2K25 team jersey", items: [[CS + "besmart/jersey.webp", "2K25 jersey, front and back", "wide"], [CS + "besmart/jersey-back.webp", "The jersey on an athlete, back view"]] },
        { t: "Outdoor & signage", items: [[CS + "besmart/billboard.webp", "Street billboard mockup", "wide"], [CS + "besmart/banner.webp", "Shop-front banner", "wide"]] },
      ],
    },
    concept: {
      name: "THE CONCEPT STORE", kicker: "Social media design · Home & hardware", logo: WK + "logo-concept.webp", acc: "#366009", acc2: "#FC8006",
      intro: "Social media for The Concept Store (agc.lk), part of Asian Group: Instagram carousels, product posts and promotional posters for furniture, décor, aluminium, bathroom and kitchen products. One clean green-and-white system keeps every post on brand.",
      facts: [["Client", "The Concept Store · agc.lk"], ["Scope", "Carousels · posters · Instagram posts"], ["Tools", "Photoshop · Illustrator"]],
      palette: [["#366009", "Concept Green"], ["#FFFFFF", "Clean White"], ["#2B2B2B", "Graphite"], ["#FC8006", "Offer Orange"]],
      type: [
        { s: "COZY TUB", cls: "t-condensed", role: "Product names", d: "Tall condensed capitals fit long product names in a square post." },
        { s: "Classic Chair", cls: "t-script", role: "Accent", d: "A flowing script adds a touch of interior-design elegance." },
        { s: "LKR 43,937.00", cls: "t-body", role: "Prices & info", d: "A clear sans keeps prices and phone numbers easy to read." },
      ],
      sections: [
        { t: "Carousels", kind: "sets", sets: [
          { t: "Sofa & Chairs", imgs: [1, 2, 3, 4].map(i => CS + `concept/armchair-${i}.webp`) },
          { t: "Artificial Plants", imgs: [1, 2, 3, 4].map(i => CS + `concept/plant-${i}.webp`) },
          { t: "Aluminium Doors & Windows", imgs: [1, 2, 3].map(i => CS + `concept/alu-${i}.webp`) },
          { t: "Shower Cubicles", imgs: [1, 2].map(i => CS + `concept/shower-${i}.webp`) },
        ] },
        { t: "Promotional posters", items: [[CS + "concept/fully-booked.webp", "Fully booked: workshop notice"], [CS + "concept/gas-hob.webp", "4-burner glass top cooker hob"], [CS + "concept/tv-unit.webp", "Floating TV wall unit offer"], [CS + "concept/ps-panels.webp", "PS wall panels, wholesale price"], [CS + "concept/sink.webp", "Stainless steel double bowl sink"], [CS + "concept/pantry.webp", "Aluminium pantry cupboard"]] },
        { t: "Instagram posts", items: [[CS + "concept/interiors.webp", "Transform your interiors"], [CS + "concept/ladder.webp", "Multi-purpose ladder"], [CS + "concept/step-ladder.webp", "Step ladder"], [CS + "concept/pegboard.webp", "Pegboard organiser"], [CS + "concept/handles.webp", "Pantry & closet handles"], [CS + "concept/sofa-leg.webp", "Gold sofa leg"]] },
      ],
    },
    roots: {
      name: "ROOTS", kicker: "Brand & social media · Organic beverage", logo: CS + "roots/logo.webp", acc: "#057E37", acc2: "#E84454",
      intro: "Campaign look for ROOTS, an organic cold beverage brand ('Consume Immediately'). A mood board set the tone: fresh leaves, natural wood and juicy fruit. Then a summer poster series for its four fresh-juice flavours: mango, soursop & king coconut, sweet orange and watermelon.",
      facts: [["Industry", "Organic cold beverage"], ["Scope", "Mood board · posters · social feed"], ["Tools", "Photoshop"]],
      palette: [["#057E37", "Roots Green"], ["#C3CAAF", "Sage"], ["#54672C", "Leaf"], ["#303821", "Forest"], ["#E84454", "Watermelon"]],
      type: [
        { s: "R O O T S", cls: "t-roots", role: "Wordmark", d: "Rounded, widely spaced capitals: soft, natural and friendly." },
        { s: "Consume Immediately", cls: "t-script", role: "Tagline", d: "A thin handwritten script, like a note on a fresh bottle." },
        { s: "Summer is Here", cls: "t-display", role: "Poster headlines", d: "Big, playful headlines for the seasonal campaign." },
      ],
      sections: [
        { t: "Mood board", items: [[CS + "roots/moodboard.webp", "ROOTS mood board"], [CS + "roots/phone.webp", "The ROOTS feed on a phone"]] },
        { t: "Poster series", items: [1, 2, 3, 4, 6].map(i => [CS + `roots/poster-${i}.webp`, ["Summer is here · 4 flavours", "It's fruit madness", "Watermelon · 100% natural", "Mango fresh juice", "", "Summer is here · sweet orange"][i - 1]]).concat([[CS + "roots/poster-5.webp", "Soursop & king coconut", "wide"]]) },
      ],
    },
  };

  const study = $("#study"), sPanel = $("#studyPanel");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const light = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) > 160; };
  const buildCase = c => {
    const tabs = ["Overview", "Palette", "Typography", ...c.sections.map(s => s.t)];
    const fig = ([src, cap, kind], i) =>
      `<figure class="sg__item ${kind || ""}" style="--i:${i % 6}"><img class="zoomable" src="${src}" alt="${esc(cap)}" loading="lazy" decoding="async"><figcaption>${esc(cap)}</figcaption></figure>`;
    const section = s => {
      const body = s.kind === "sets"
        ? s.sets.map(set => `<div class="sset"><p class="sset__t"><b>${esc(set.t)}</b><small>${set.imgs.length} slides · drag or scroll sideways</small></p><div class="sset__row">${set.imgs.map((src, i) =>
            `<figure class="sset__slide" style="--i:${i}"><img class="zoomable" src="${src}" alt="${esc(set.t)} carousel, slide ${i + 1}" loading="lazy" decoding="async"><span>${i + 1}/${set.imgs.length}</span></figure>`).join("")}</div></div>`).join("")
        : `<div class="sg">${s.items.map(fig).join("")}</div>`;
      return `<section class="ss" id="ss-${slug(s.t)}"><h3 class="ss__t"><span>${esc(s.t)}</span></h3>${s.note ? `<p class="ss__note">${esc(s.note)}</p>` : ""}<div data-gal>${body}</div></section>`;
    };
    return `
      <header class="sh" id="ss-overview">
        <div class="sh__logo"><img src="${c.logo}" alt="${esc(c.name)} logo"></div>
        <div class="sh__txt">
          <p class="label">${esc(c.kicker)}</p>
          <h2 class="sh__name">${[...c.name].map((ch, i) => `<span style="--i:${i}">${ch === " " ? "&nbsp;" : esc(ch)}</span>`).join("")}</h2>
          <p class="sh__intro">${esc(c.intro)}</p>
          <dl class="sh__facts">${c.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        </div>
      </header>
      <nav class="stabs" aria-label="Case study sections">${tabs.map((t, i) => `<button data-go="ss-${slug(t)}" class="${i ? "" : "on"}">${esc(t)}</button>`).join("")}</nav>
      <section class="ss" id="ss-palette"><h3 class="ss__t"><span>Colour palette</span></h3><p class="ss__note">Click a colour to copy its HEX code.</p>
        <div class="spal">${c.palette.map(([hex, nm], i) => `<button class="spal__c ${light(hex) ? "lt" : ""}" style="--c:${hex};--i:${i}" data-hex="${hex}"><b>${esc(nm)}</b><span>${hex}</span><small>RGB ${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)}</small></button>`).join("")}</div></section>
      <section class="ss" id="ss-typography"><h3 class="ss__t"><span>Typography</span></h3>
        <div class="stype">${c.type.map((t, i) => `<div class="stype__c" style="--i:${i}"><p class="stype__s ${t.cls}">${esc(t.s)}</p><p class="stype__r">${esc(t.role)}</p><p class="stype__d">${esc(t.d)}</p></div>`).join("")}</div></section>
      ${c.sections.map(section).join("")}
      <footer class="sfoot"><button class="sfoot__close">← Back to the portfolio</button></footer>`;
  };
  let lastTile = null, sIO = null;
  const openCase = (key, from) => {
    const c = CASES[key]; if (!c) return;
    lastTile = from || null;
    sPanel.innerHTML = buildCase(c);
    study.style.setProperty("--acc", c.acc); study.style.setProperty("--acc2", c.acc2);
    // the wipe grows from the clicked logo
    const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const wx = Math.min(innerWidth, Math.max(0, r.left + r.width / 2)), wy = Math.min(innerHeight, Math.max(0, r.top + r.height / 2));
    const wr = Math.hypot(Math.max(wx, innerWidth - wx), Math.max(wy, innerHeight - wy)) + 20;   // reach the farthest corner
    study.style.setProperty("--wx", wx + "px"); study.style.setProperty("--wy", wy + "px"); study.style.setProperty("--wr", wr + "px");
    study.hidden = false; sPanel.scrollTop = 0;
    document.documentElement.classList.add("no-scroll");
    study.offsetWidth; setTimeout(() => study.classList.add("open"), 20);   // next frame: let the closed state paint first
    // sections animate in as they scroll into view inside the panel
    sIO?.disconnect();
    sIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); sIO.unobserve(e.target); } }), { root: sPanel, threshold: 0.12 });
    $$(".ss, .sh", sPanel).forEach(el => sIO.observe(el));
    $$(".zoomable", sPanel).forEach(el => hoverLabel(el, "View"));
    $(".study__close").focus({ preventScroll: true });
    history.replaceState(null, "", "#case-" + key);
  };
  const closeCase = () => {
    if (study.hidden) return;
    study.classList.remove("open");
    document.documentElement.classList.remove("no-scroll");
    setTimeout(() => { study.hidden = true; sPanel.innerHTML = ""; }, 650);
    history.replaceState(null, "", location.pathname + location.search);
    lastTile?.focus({ preventScroll: true });
  };
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-case]");
    if (t) { e.preventDefault(); openCase(t.dataset.case, t); }
  });
  $$(".has-case").forEach(t => t.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCase(t.dataset.case, t); } }));
  $$(".has-case").forEach(el => hoverLabel(el, "Open"));
  $("#studyClose").addEventListener("click", closeCase);
  sPanel.addEventListener("click", e => {
    if (e.target.closest(".sfoot__close")) return closeCase();
    const go = e.target.closest("[data-go]");
    if (go) { const s = $("#" + go.dataset.go, sPanel); if (s) sPanel.scrollTo({ top: s.offsetTop - 70, behavior: "smooth" }); }
    const sw = e.target.closest(".spal__c");
    if (sw) { navigator.clipboard?.writeText(sw.dataset.hex); showToast?.(`Copied ${sw.dataset.hex}`); sw.classList.add("copied"); setTimeout(() => sw.classList.remove("copied"), 900); }
  });
  // the tab bar follows the reader
  sPanel.addEventListener("scroll", () => {
    const tabs = $$(".stabs button", sPanel); let cur = tabs[0];
    tabs.forEach(b => { const s = $("#" + b.dataset.go, sPanel); if (s && s.offsetTop - 140 <= sPanel.scrollTop) cur = b; });
    tabs.forEach(b => b.classList.toggle("on", b === cur));
  }, { passive: true });
  // drag-to-scroll for the carousel strips
  sPanel.addEventListener("pointerdown", e => {
    const row = e.target.closest(".sset__row"); if (!row || e.pointerType !== "mouse") return;
    const x0 = e.clientX, s0 = row.scrollLeft; let moved = false;
    const mv = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 4) moved = true; row.scrollLeft = s0 - dx; };
    const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up);
      if (moved) addEventListener("click", ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); };
    addEventListener("pointermove", mv); addEventListener("pointerup", up);
    e.preventDefault();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !$("#lightbox").classList.contains("open")) closeCase(); });
  if (location.hash.startsWith("#case-")) openCase(location.hash.slice(6));

  /* ---------- Photography: Sri Lanka & Qatar ----------
     The maps are real outlines (longitude / latitude points) smoothed into
     curves; each destination opens its own themed, animated journey. */
  const smooth = pts => {                     // closed Catmull-Rom curve through the points
    const n = pts.length; let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    return d + "Z";
  };
  const lkP = ([lo, la]) => [+(11 + (lo - 79.6) * 93).toFixed(1), +(20 + (9.9 - la) * 93).toFixed(1)];
  const qaP = ([lo, la]) => [+(20 + (lo - 50.72) * 208).toFixed(1), +(28 + (26.2 - la) * 208).toFixed(1)];
  const LK = [[80.23,9.83],[80.42,9.62],[80.62,9.42],[80.83,9.25],[80.98,8.98],[81.12,8.75],[81.23,8.55],[81.35,8.4],[81.45,8.2],[81.58,8],[81.7,7.78],[81.8,7.55],[81.85,7.3],[81.85,7.05],[81.8,6.85],[81.7,6.62],[81.55,6.43],[81.35,6.25],[81.12,6.12],[80.9,6.02],[80.65,5.93],[80.45,5.95],[80.25,6.03],[80.1,6.2],[79.98,6.45],[79.9,6.7],[79.85,6.95],[79.82,7.25],[79.8,7.55],[79.79,7.85],[79.78,8.1],[79.85,8.35],[79.92,8.6],[79.92,8.85],[79.9,9.05],[80.05,9.25],[80.05,9.45],[79.92,9.62],[79.95,9.78],[80.1,9.82]].map(lkP);
  const QA = [[51.21,26.15],[51.33,26.1],[51.45,25.98],[51.57,25.9],[51.52,25.75],[51.5,25.6],[51.52,25.45],[51.55,25.33],[51.52,25.28],[51.58,25.2],[51.61,25.1],[51.58,24.98],[51.48,24.82],[51.4,24.65],[51.25,24.58],[51.1,24.47],[50.95,24.55],[50.83,24.75],[50.78,24.9],[50.8,25.1],[50.78,25.3],[50.82,25.48],[50.9,25.62],[50.98,25.8],[51.05,25.98],[51.12,26.1]].map(qaP);
  $$(".lk-shape").forEach(p => p.setAttribute("d", smooth(LK)));
  $$(".qa-shape").forEach(p => p.setAttribute("d", smooth(QA)));
  const LKPINS = { colombo: ["Colombo", 79.86, 6.93], kandy: ["Kandy", 80.64, 7.29], nuwara: ["Nuwara Eliya", 80.78, 6.97], ella: ["Ella", 81.05, 6.87] };
  const route = [[79.86,6.93],[80.2,7.15],[80.64,7.29],[80.75,7.05],[80.78,6.97],[80.95,6.9],[81.05,6.87]].map(lkP);
  const lkRoute = $(".lk-route");
  if (lkRoute) {
    lkRoute.setAttribute("d", "M" + route.map(p => p.join(",")).join(" L"));
    $(".lk-pins").innerHTML = Object.entries(LKPINS).map(([k, [nm, lo, la]], i) => {
      const [x, y] = lkP([lo, la]), left = k === "colombo" || k === "nuwara";
      return `<g class="pin${k === "kandy" ? " pin--stop" : ""}" data-place="${k}" style="--i:${i}" transform="translate(${x} ${y})"><circle class="pin__pulse" r="9"/><circle class="pin__dot" r="${k === "kandy" ? 3 : 5}"/><text x="${left ? -9 : 9}" y="${k === "nuwara" ? 14 : -8}" text-anchor="${left ? "end" : "start"}">${nm}</text></g>`;
    }).join("");
    const [dx, dy] = qaP([51.53, 25.29]);
    $(".qa-pins").innerHTML = `<g class="pin" transform="translate(${dx} ${dy})"><circle class="pin__pulse" r="12"/><circle class="pin__dot" r="6"/><text x="-12" y="4" text-anchor="end">Doha</text></g>`;
  }
  const P = "assets/img/case/photo/";
  const LKPH = [
    ["srilanka-3", "ella", "The blue train on the Nine Arch Bridge"], ["srilanka-1", "ella", "Waterfall by the road, Ella"],
    ["srilanka-7", "nuwara", "Welcome to Nuwara Eliya"], ["srilanka-2", "nuwara", "A bus through the misty hill country"],
    ["srilanka-4", "colombo", "Lotus Tower, Colombo"], ["srilanka-5", "colombo", "Lotus Tower from the rail tracks"],
    ["srilanka-8", "nuwara", "Winding road through the tea hills"], ["srilanka-6", "", "Colonial-era building at dusk"],
  ];
  const QAPH = [["qatar-1", "Golden hour on the promenade"], ["qatar-4", "The spiral minaret at night"], ["qatar-3", "A canal walk under painted skies"], ["qatar-2", "The World Cup mascot statue"]];
  const tp = $(".trip__photos");
  if (tp) tp.innerHTML = LKPH.map(([f, pl, cap], i) =>
    `<figure class="pola" data-place="${pl}" style="--i:${i};--r:${[-6, 4, -3, 7, -5, 3, 5, -2][i]}deg"><img class="zoomable" src="${P + f}.webp" alt="${cap}" loading="lazy" decoding="async"><figcaption>${cap}</figcaption></figure>`).join("");
  const qa = $(".qa__arches");
  if (qa) qa.innerHTML = QAPH.map(([f, cap], i) =>
    `<figure class="arch" style="--i:${i}"><img class="zoomable" src="${P + f}.webp" alt="${cap}" loading="lazy" decoding="async"><figcaption>${cap}</figcaption></figure>`).join("");
  // hovering a pin lights up the photos taken there
  $$(".lk-pins .pin").forEach(g => {
    const on = v => $$(".pola").forEach(p => p.classList.toggle("dim", v && p.dataset.place !== g.dataset.place));
    g.addEventListener("mouseenter", () => on(true)); g.addEventListener("mouseleave", () => on(false));
  });
  $$(".pola").forEach(p => {
    const pin = $(`.lk-pins .pin[data-place="${p.dataset.place}"]`);
    p.addEventListener("mouseenter", () => pin?.classList.add("hot")); p.addEventListener("mouseleave", () => pin?.classList.remove("hot"));
  });
  // the train runs the hill-country line on a loop
  const train = $(".lk-train");
  if (train && lkRoute) {
    const L = lkRoute.getTotalLength(); let t0 = 0;
    const run = now => {
      if (!$("#trip-lk").hidden) { t0 ||= now; const k = ((now - t0) / 6000) % 1, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; const p = lkRoute.getPointAtLength(e * L); train.setAttribute("cx", p.x); train.setAttribute("cy", p.y); }
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
  // film strip: all 12 shots, doubled so the loop never shows a gap
  const ft = $("#filmTrack");
  if (ft) {
    const all = [...LKPH.map(([f, , c]) => [f, c]), ...QAPH];
    const frame = ([f, c], i, dup) => `<figure class="film__f"${dup ? ' aria-hidden="true"' : ""}><img ${dup ? `data-twin="${i}"` : 'class="zoomable"'} src="${P + f}.webp" alt="${c}" loading="lazy" decoding="async"><span>${String(i + 1).padStart(2, "0")}A</span></figure>`;
    ft.innerHTML = all.map((p, i) => frame(p, i)).join("") + all.map((p, i) => frame(p, i, true)).join("");
    ft.addEventListener("click", e => { const tw = e.target.closest("[data-twin]"); if (tw) $$(".zoomable", ft)[+tw.dataset.twin].click(); });
  }
  /* camera aperture: a six-blade iris closes on the card, the flash fires,
     and it opens again on the journey */
  const iris = $("#iris"), irisHole = $("#irisHole"), irisBl = $("#irisBlades"), flash = $("#flash");
  const irisDraw = (x, y, r, rot) => {
    const pts = [...Array(6)].map((_, i) => { const a = rot + i * Math.PI / 3; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
    irisHole.setAttribute("points", pts.map(p => p.join(",")).join(" "));
    const L = Math.hypot(innerWidth, innerHeight);
    irisBl.innerHTML = pts.map((p, i) => { const q = pts[(i + 1) % 6], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
      return `<line x1="${p[0]}" y1="${p[1]}" x2="${p[0] - dx / d * L}" y2="${p[1] - dy / d * L}"/>`; }).join("");
  };
  const irisAnim = (x, y, r0, r1, ms, inEase) => new Promise(res => {
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = inEase ? k * k * k : 1 - Math.pow(1 - k, 3);
      irisDraw(x, y, r0 + (r1 - r0) * e, (1 - e) * (inEase ? 0 : 1.2) + (inEase ? e * 1.2 : 0));
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const shutter = async (x, y, mid) => {
    if (reduce) { mid(); return; }
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.25;
    iris.classList.add("on");
    await irisAnim(x, y, R, 0, 420, true);                    // blades close
    flash.classList.remove("go"); flash.offsetWidth; flash.classList.add("go");
    mid();                                                    // the journey opens behind the closed iris
    await new Promise(r => setTimeout(r, 140));
    const nx = innerWidth / 2, ny = innerHeight / 2;
    await irisAnim(nx, ny, 0, Math.hypot(nx, ny) * 1.25, 620, false);   // and open again
    iris.classList.remove("on");
  };
  $$(".dest__card").forEach(card => card.addEventListener("click", e => {
    const id = "trip-" + card.dataset.trip, panel = $("#" + id), opening = panel.hidden;
    if (opening && !card.dataset.shot) {
      card.dataset.shot = 1;
      shutter(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, () => { card.click(); delete card.dataset.shot; });
      return;
    }
    delete card.dataset.shot;
    $$(".trip").forEach(tr => { tr.hidden = true; tr.classList.remove("play"); });
    $$(".dest__card").forEach(c => { c.setAttribute("aria-expanded", false); c.classList.remove("on"); });
    if (!opening) return;
    panel.hidden = false; card.setAttribute("aria-expanded", true); card.classList.add("on");
    $$(".zoomable", panel).forEach(el => { if (!el.dataset.hl) { el.dataset.hl = 1; hoverLabel(el, "View"); } });
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add("play")));
    // hidden behind the closed iris, so jump straight there (no smooth scroll)
    scrollTo({ top: panel.getBoundingClientRect().top + scrollY - 80, behavior: reduce ? "instant" : (iris.classList.contains("on") ? "instant" : "smooth") });
  }));
  /* ---------- Posters & posts: brand filter ---------- */
  const pg = $("#pg");
  if (pg) $(".pg__filter").addEventListener("click", e => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    $$(".pg__filter [data-f]").forEach(x => x.classList.toggle("on", x === b));
    const f = b.dataset.f, items = $$(".pg__item", pg);
    items.forEach(it => it.classList.add("out"));            // everything shrinks away...
    setTimeout(() => items.forEach((it, i) => {               // ...then the chosen brand pops back in
      const keep = f === "all" || it.dataset.brand === f;
      it.classList.toggle("gone", !keep);
      if (keep) setTimeout(() => it.classList.remove("out"), 40 + (i % 8) * 45);
    }), 320);
  });
  /* ---------- Floating Hire me ----------
     Fixed to the bottom-right of what you actually see. Page zoom (Ctrl +/-)
     and pinch zoom would normally grow it or push it off screen, so we undo
     both: anchor to the visual viewport and scale by 1 / zoom. */
  const HIRE_EMAIL = "remas.official@gmail.com";
  const hire = $("#hire"), hireBtn = $("#hireBtn");
  const baseDPR = devicePixelRatio || 1;
  const placeHire = () => {
    const vv = visualViewport;
    const pinch = vv ? vv.scale : 1;
    const pageZoom = (devicePixelRatio || 1) / baseDPR;
    const ax = vv ? vv.offsetLeft + vv.width : innerWidth, ay = vv ? vv.offsetTop + vv.height : innerHeight;
    hire.style.setProperty("--hx", ax + "px"); hire.style.setProperty("--hy", ay + "px");
    hire.style.setProperty("--hs", 1 / (pinch * pageZoom));
  };
  placeHire();
  addEventListener("resize", placeHire);
  visualViewport?.addEventListener("resize", placeHire);
  visualViewport?.addEventListener("scroll", placeHire);
  let hireTopic = "Branding";
  const mailParts = () => {
    const subject = `Hire enquiry: ${hireTopic}`;
    const body = `Hi Rimas,\n\nI saw your portfolio and I'd like to work with you on ${hireTopic.toLowerCase()}.\n\nName:\nCompany:\nProject details:\nTimeline / budget:\n\nThanks!`;
    return { subject, body };
  };
  const refreshMail = () => {
    const { subject, body } = mailParts(), q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $("#hireMail").href = `mailto:${HIRE_EMAIL}?${q}`;
    $("#hireGmail").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(HIRE_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  refreshMail();
  $("#hireChips").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#hireChips button").forEach(x => x.classList.toggle("on", x === b));
    hireTopic = b.textContent; refreshMail();
  });
  hireBtn.addEventListener("click", () => {
    const open = !hire.classList.contains("open");
    hire.classList.toggle("open", open); hireBtn.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", e => { if (!hire.contains(e.target)) { hire.classList.remove("open"); hireBtn.setAttribute("aria-expanded", false); } });
  hoverLabel(hireBtn, "Hi!");
  /* ---------- 03 CV Design: client files -> profile -> full CV / cover letter ----------
     review: paste the client's own words here (from their WhatsApp / e-mail).
     Left empty, no review is shown: reviews must be real. */
  const CVP = "assets/img/cv/";
  const CVS = [
    { k: "eddahim", name: "Mohamed Eddahim", role: "Chef de Partie · Pastry Chef", field: "Hospitality", cv: 3, cl: 1, review: "" },
    { k: "steven", name: "Steven Habib", role: "Sales Director · Business Development", field: "Sales", cv: 2, cl: 0, review: "" },
    { k: "zineb", name: "Zineb El Moutadaine", role: "Receptionist · Administration", field: "Admin", cv: 1, cl: 1, review: "" },
    { k: "zaky", name: "Mohamed Zaky", role: "Financial Accountant · Senior Accountant", field: "Finance", cv: 2, cl: 0, review: "" },
    { k: "rihab", name: "Rihab Dahmani", role: "Supervisor · Administrative Secretary", field: "Admin", cv: 2, cl: 1, review: "" },
    { k: "yousef", name: "Yousef Al-Janahi", role: "Product Management Specialist", field: "Banking", cv: 1, cl: 0, review: "" },
    { k: "laith", name: "Laith Abdullah", role: "Gym Trainer · Client Relations", field: "Sports", cv: 2, cl: 0, review: "" },
    { k: "genilyn", name: "Genilyn M. Lasang", role: "Cashier · Waitress", field: "Hospitality", cv: 1, cl: 0, review: "" },
  ];
  const cvFiles = $("#cvFiles"), cvx = $("#cvx"), cvxPanel = $("#cvxPanel");
  const stars = '<span class="cvx__stars" aria-label="5 out of 5 stars">★★★★★</span>';
  const HASPHOTO = ["steven", "zaky", "eddahim", "genilyn", "zineb"];
  // client photo cut from their CV; initials when the CV has no photo
  const avatar = (c, cls) => HASPHOTO.includes(c.k)
    ? `<span class="${cls}"><img src="${CVP + c.k}-photo.webp" alt="" loading="lazy" decoding="async"></span>`
    : `<span class="${cls} ini">${c.name.split(/[\s-]+/).filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join("")}</span>`;
  if (cvFiles) {
    cvFiles.innerHTML = CVS.map((c, i) => `
      <button class="cvf reveal" data-cv="${i}" style="--i:${i}">
        <span class="cvf__tab">File ${String(i + 1).padStart(2, "0")} · ${c.field}</span>
        <span class="cvf__paper"><img src="${CVP + c.k}-cv-thumb.webp" alt="" loading="lazy" decoding="async"></span>
        ${avatar(c, "cvf__av")}
        <span class="cvf__name">${c.name}</span>
        <span class="cvf__role">${c.role}</span>
        <span class="cvf__docs"><i>CV</i>${c.cl ? "<i>Cover letter</i>" : ""}</span>
      </button>`).join("");
    $$(".cvf", cvFiles).forEach(el => { io.observe(el); hoverLabel(el, "Open"); });

    // reviews block appears only once real reviews are filled in
    const withRv = CVS.filter(c => c.review.trim());
    if (withRv.length) {
      $("#cvReviews").hidden = false;
      $("#cvReviewList").innerHTML = withRv.map(c =>
        `<blockquote class="cvd__q reveal">${stars}<p>“${c.review}”</p><cite>${c.name} <small>${c.role}</small></cite></blockquote>`).join("");
      $$(".cvd__q").forEach(el => io.observe(el));
    }

    let cvOpenIdx = -1, cvLast = null;
    const pagesHtml = (c, kind) => {
      const n = kind === "cv" ? c.cv : c.cl;
      return [...Array(n)].map((_, p) =>
        `<figure class="cvx__page" style="--i:${p}"><img class="zoomable" src="${CVP + c.k}-${kind}-${p + 1}.webp" alt="${c.name}, ${kind === "cv" ? "CV" : "cover letter"} page ${p + 1}" loading="lazy" decoding="async"><figcaption>Page ${p + 1} / ${n}</figcaption></figure>`).join("");
    };
    const profile = c => `
      <button class="cvx__close" data-cvx-close aria-label="Close">✕</button>
      <div class="cvx__profile">
        <div class="cvx__cover"><img src="${CVP + c.k}-cv-thumb.webp" alt="${c.name} CV, first page"></div>
        <div class="cvx__info">
          <p class="cvx__kicker">CV &amp; cover letter service · File ${String(cvOpenIdx + 1).padStart(2, "0")}</p>
          <div class="cvx__who">${avatar(c, "cvx__av")}<h3 class="cvx__h"><span class="script y">Career makeover</span>${c.name}</h3></div>
          <p class="cvx__role">${c.role}</p>
          <ul class="cvx__meta"><li><b>Industry</b>${c.field}</li><li><b>Delivered</b>CV${c.cl ? " + cover letter" : ""}</li><li><b>Location</b>Doha, Qatar</li></ul>
          ${c.review.trim() ? `<blockquote class="cvx__rv">${stars}<p>“${c.review}”</p><cite>${c.name}</cite></blockquote>` : ""}
          <p class="cvx__explore">Explore ${c.name.split(" ")[0]}'s documents <small>(contact details hidden)</small></p>
          <div class="cvx__btns">
            <button class="cvx__go" data-cvx-open="cv">📄 Open CV <span>→</span></button>
            ${c.cl ? '<button class="cvx__go alt" data-cvx-open="cl">✉️ Open cover letter <span>→</span></button>' : ""}
          </div>
        </div>
      </div>
      <div class="cvx__viewer" hidden>
        <div class="cvx__bar">
          <button class="cvx__back" data-cvx-back>← Profile</button>
          <div class="cvx__tabs" role="tablist">
            <button role="tab" data-cvx-tab="cv" aria-selected="true">CV</button>
            ${c.cl ? '<button role="tab" data-cvx-tab="cl" aria-selected="false">Cover letter</button>' : ""}
          </div>
        </div>
        <div class="cvx__pages" data-gal></div>
      </div>
      <nav class="cvx__nav"><button data-cvx-step="-1" aria-label="Previous client">‹ Prev file</button><button data-cvx-step="1" aria-label="Next client">Next file ›</button></nav>`;
    const showTab = kind => {
      const c = CVS[cvOpenIdx], pg = $(".cvx__pages", cvxPanel);
      pg.innerHTML = pagesHtml(c, kind);
      $$("[data-cvx-tab]", cvxPanel).forEach(b => b.setAttribute("aria-selected", b.dataset.cvxTab === kind));
      $$(".zoomable", pg).forEach(el => hoverLabel(el, "Zoom"));
      pg.classList.remove("play"); pg.offsetWidth; pg.classList.add("play");
    };
    const openCv = (i, from) => {
      cvOpenIdx = (i + CVS.length) % CVS.length;
      cvxPanel.innerHTML = profile(CVS[cvOpenIdx]);
      if (from) {
        const r = from.getBoundingClientRect();
        cvx.style.setProperty("--fx", r.left + r.width / 2 + "px"); cvx.style.setProperty("--fy", r.top + r.height / 2 + "px");
        cvLast = from;
      }
      if (cvx.hidden) {
        cvx.hidden = false; document.documentElement.classList.add("no-scroll");
        setTimeout(() => cvx.classList.add("open"), 20);
      } else { cvxPanel.classList.remove("swap"); cvxPanel.offsetWidth; cvxPanel.classList.add("swap"); }
      $(".cvx__go", cvxPanel)?.focus({ preventScroll: true });
    };
    const closeCv = () => {
      cvx.classList.remove("open"); document.documentElement.classList.remove("no-scroll");
      setTimeout(() => { cvx.hidden = true; cvxPanel.innerHTML = ""; }, 450);
      if (cvLast) cvLast.focus({ preventScroll: true });
    };
    cvFiles.addEventListener("click", e => { const f = e.target.closest(".cvf"); if (f) openCv(+f.dataset.cv, f); });
    cvx.addEventListener("click", e => {
      const t = e.target;
      if (t === cvx || t.closest("[data-cvx-close]")) return closeCv();
      const op = t.closest("[data-cvx-open]");
      if (op) {
        $(".cvx__profile", cvxPanel).hidden = true; $(".cvx__viewer", cvxPanel).hidden = false;
        cvxPanel.scrollTop = 0; showTab(op.dataset.cvxOpen); return;
      }
      if (t.closest("[data-cvx-back]")) { $(".cvx__profile", cvxPanel).hidden = false; $(".cvx__viewer", cvxPanel).hidden = true; return; }
      const tab = t.closest("[data-cvx-tab]"); if (tab) return showTab(tab.dataset.cvxTab);
      const st = t.closest("[data-cvx-step]"); if (st) openCv(cvOpenIdx + +st.dataset.cvxStep);
    });
    addEventListener("keydown", e => {
      if (cvx.hidden || $("#lightbox")?.classList.contains("open")) return;
      if (e.key === "Escape") closeCv();
      else if (e.key === "ArrowRight") openCv(cvOpenIdx + 1);
      else if (e.key === "ArrowLeft") openCv(cvOpenIdx - 1);
    });
  }

  /* ---------- Lightbox: arrows step through the same gallery ---------- */
  const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
  let lbList = [], lbI = 0;
  const close = () => lb.classList.remove("open");
  const show = i => {
    lbI = (i + lbList.length) % lbList.length; const img = lbList[lbI];
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    lbCap.textContent = lbList.length > 1 ? `${img.alt}  ·  ${lbI + 1} / ${lbList.length}` : img.alt;
    lb.classList.toggle("multi", lbList.length > 1);
  };
  document.addEventListener("click", e => {
    const img = e.target.closest(".zoomable");
    if (!img || lb.contains(img)) return;
    const gal = img.closest("[data-gal]");
    lbList = gal ? $$(".zoomable", gal) : [img];
    show(lbList.indexOf(img)); lb.classList.add("open");
  });
  $("#lbPrev").addEventListener("click", e => { e.stopPropagation(); show(lbI - 1); });
  $("#lbNext").addEventListener("click", e => { e.stopPropagation(); show(lbI + 1); });
  lb.addEventListener("click", e => { if (e.target === lb || e.target.id === "lbClose") close(); });
  addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(lbI + 1);
    if (e.key === "ArrowLeft") show(lbI - 1);
  });
})();
