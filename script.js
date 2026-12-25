"use strict";
{
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Both languages are plain pages with the same layout. A click on the other one swaps the words in place,
   so the films, the robot and a game of darts go on and the page stays where it was.
   If anything doesn't fit, the link opens the other page as usual. */
const page = document.documentElement, first = page.lang, reword = [];
let cs = first === "cs";
const tr = (a, b) => cs ? a : b;
{
  const parts = "title, meta[name=description], link[rel=canonical], body", langs = document.querySelector(".lang");
  const all = doc => [...doc.querySelectorAll(parts)], kids = n => [...n.childNodes].filter(c => c.nodeType === 1 || c.nodeType === 3 && c.data.trim());
  const alike = (a, b) => a.length === b.length && a.every((n, i) => n.nodeName === b[i].nodeName);
  // A copy from before the script changes anything, in a document that loads nothing
  const still = document.implementation.createHTMLDocument(""), old = all(document).map(n => still.importNode(n, true)), words = [];
  const match = (n, a, b) => {
    if (a.isEqualNode(b)) return;
    if (b.nodeType === 3) { words.push([n, "data", a.data, b.data]); return; }
    const now = b.getAttributeNames().filter(k => a.getAttribute(k) !== b.getAttribute(k)), was = kids(a), next = kids(b);
    if (b.localName === "script" && now.length) throw Error("a newer page");
    for (const k of now) words.push([n, "@" + k, a.getAttribute(k) ?? "", b.getAttribute(k)]);
    if (alike(was, next)) {
      if (was.every((c, i) => c.isEqualNode(next[i]))) return;
      const live = kids(n);
      if (!alike(live, next)) throw Error("changed since");
      next.forEach((c, i) => match(live[i], was[i], c));
    }
    else if (b.querySelector("[id], [data-film], button, canvas, img, script")) throw Error("another layout");
    else words.push([n, "innerHTML", a.innerHTML, b.innerHTML]);
  };
  let other;
  const load = () => other ??= fetch(langs.querySelector("a").href).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(text => {
    const doc = new DOMParser().parseFromString(text, "text/html"), next = all(doc);
    if (!alike(old, next)) throw Error("another layout");
    all(document).forEach((n, i) => match(n, old[i], next[i]));
    words.push([page, "@lang", first, doc.documentElement.lang]);
  });
  const swap = to => {
    // What is at the top of the screen stays there, although the texts differ in length
    const mark = scrollY > 0 && [...document.querySelectorAll("main h1, main h2, main h3, main p, main dt, main figure, main .poster, .pad, footer")].find(e => e.getBoundingClientRect().bottom > 90);
    const y = mark && mark.getBoundingClientRect().top, side = to.hreflang === first ? 2 : 3, href = to.href;
    for (const word of words) word[1][0] === "@" ? word[0].setAttribute(word[1].slice(1), word[side]) : word[0][word[1]] = word[side];
    cs = page.lang === "cs";
    history.replaceState(null, "", href);
    reword.forEach(f => f());
    if (mark) scrollBy({ top: mark.getBoundingClientRect().top - y, behavior: "instant" });
    langs.querySelector("a").focus({ preventScroll: true });
  };
  for (const kind of ["pointerenter", "touchstart", "focusin"]) langs.addEventListener(kind, () => load().catch(() => {}), { passive: true });
  langs.addEventListener("click", async ev => {
    const to = ev.target.closest("a");
    // A page translated by the browser has its words somewhere else
    if (!to || ev.metaKey || ev.ctrlKey || ev.shiftKey || /translated/.test(page.className)) return;
    ev.preventDefault();
    try { await load(); } catch { location.href = to.href; return; }
    if (!to.isConnected) return;
    if (calm || !document.startViewTransition) swap(to);
    else document.startViewTransition(() => { if (to.isConnected) swap(to); }).ready.catch(() => {});
  });
}

/* Sprayed colour: dots get rarer with the distance from each spot.
   data-spots holds x, y, reach and strength, the first three as a share of the box. */
const seeded = s => () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
function spray(cv, w, h) {
  const dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d"), rnd = seeded(7), narrow = innerWidth <= 700;
  cv.width = w * dpr; cv.height = h * dpr;
  c.scale(dpr, dpr);
  const [x, y, reach, power] = (narrow && cv.dataset.narrow || cv.dataset.spots).split(",").map(Number);
  const r = reach * Math.max(w, h), n = Math.min(90000, r * r * .13 * power), step = cv.drawn ? n : 4000, turn = cv.turn = {};
  let i = 0;
  const some = () => {
    if (cv.turn !== turn) return;
    for (const end = Math.min(n, i + step); i < end; i++) {
      const a = rnd() * 6.283, d = Math.abs(rnd() + rnd() + rnd() - 1.5) / 1.5 * r;
      const px = x * w + Math.cos(a) * d, py = y * h + Math.sin(a) * d * .9;
      if (px < 0 || py < 0 || px > w || py > h) continue;
      const light = !cv.dataset.c && d < r * .5 && rnd() < .42, s = .7 + rnd() * 1.1;
      c.globalAlpha = light ? .35 + rnd() * .4 : .35 + rnd() * .55;
      c.fillStyle = light ? "#fff" : cv.dataset.c || "#2460ff";
      c.fillRect(px, py, s, s);
    }
    if (i < n) requestAnimationFrame(some); else cv.drawn = true;
  };
  some();
}
/* Drawn a little in every frame, only near the screen, and again when the size changes */
const sizes = new ResizeObserver(all => all.forEach(({ target: cv, contentRect: { width: w, height: h } }) => {
  clearTimeout(cv.wait);
  if (w && h) cv.turn ? cv.wait = setTimeout(spray, 150, cv, w, h) : spray(cv, w, h);
}));
/* A busy browser reports several changes at once, only the last one is true now */
const seenNow = all => all.at(-1).isIntersecting;
const nearby = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { nearby.unobserve(e.target); sizes.observe(e.target); } }), { rootMargin: "600px" });
document.querySelectorAll(".spray").forEach(cv => nearby.observe(cv));

/* Links inside the page only scroll, the address stays clean. Projects have their own pages, so a link to one opens it. */
const jump = id => {
  const el = id && $(id);
  if (!el) return scrollTo({ top: 0 });
  if (el.matches("a")) return void (location.href = el.href);
  el.scrollIntoView();
  el.tabIndex = -1; el.focus({ preventScroll: true });
};
document.addEventListener("click", ev => {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
  const a = ev.target.closest('a[href^="#"], #home-link');
  if (a) { ev.preventDefault(); jump(a.hash.slice(1)); }
});
const old = location.hash && $(location.hash.slice(1));
if (old && old.matches(".proj")) location.replace(old.href);
else if (location.hash) addEventListener("load", () => setTimeout(() => history.replaceState(null, "", location.pathname + location.search), 100));

/* In full screen, Safari on the Mac can draw its tab strip over the page once it scrolls. The menu moves below it then. */
if (/^Apple/.test(navigator.vendor) && !navigator.maxTouchPoints) {
  const root = document.documentElement.classList;
  const fit = () => root.toggle("low", outerWidth >= screen.width && outerHeight >= screen.availHeight);
  const move = () => root.toggle("moved", scrollY > 2);
  fit(); addEventListener("resize", fit);
  move(); addEventListener("scroll", move, { passive: true });
}

/* The arrow drives the route once and draws it on the way. The path has pathLength 1.
   Its points are worked out here, asking the browser for them is slow on phones. */
if (!calm && $("route")) {
  const route = $("route"), arrow = $("car-arrow"), time = 3800, n = 240;
  const [x, y, ...c] = route.getAttribute("d").match(/-?\d+/g).map(Number), raw = [[x, y, 0]], points = [];
  for (let i = 0; i < c.length; i += 6) {
    const [px, py] = raw.at(-1);
    for (let k = 1; k <= 40; k++) {
      const t = k / 40, u = 1 - t, mix = (a, b, d, e) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * e;
      const qx = mix(px, c[i], c[i + 2], c[i + 4]), qy = mix(py, c[i + 1], c[i + 3], c[i + 5]), [lx, ly, l] = raw.at(-1);
      raw.push([qx, qy, l + Math.hypot(qx - lx, qy - ly)]);
    }
  }
  for (let i = 0, k = 1; i <= n; i++) {
    const at = i / n * raw.at(-1)[2];
    while (k < raw.length - 1 && raw[k][2] < at) k++;
    const [ax, ay, a] = raw[k - 1], [bx, by, b] = raw[k], v = (at - a) / (b - a);
    points.push([ax + (bx - ax) * v, ay + (by - ay) * v]);
  }
  const spot = at => { const v = clamp(at, 0, 1) * n, i = Math.min(n - 1, Math.floor(v)), [ax, ay] = points[i], [bx, by] = points[i + 1]; return [ax + (bx - ax) * (v - i), ay + (by - ay) * (v - i)]; };
  route.style.strokeDasharray = 1;
  let start;
  const drive = now => {
    start ??= now;
    const t = Math.min(1, (now - start) / time), at = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, p = spot(at), q = spot(at - 1 / n), f = spot(at + 1 / n);
    route.style.strokeDashoffset = 1 - at;
    arrow.setAttribute("transform", `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(Math.atan2(f[1] - q[1], f[0] - q[0]) * 57.296).toFixed(1)})`);
    if (t < 1) requestAnimationFrame(drive); else route.style.strokeDasharray = "";
  };
  drive(performance.now());
}

/* The robot passes what you ask for. Its 3D model loads only when someone comes near. */
if ($("robot")) {
  const canvas = $("robot"), asks = [...$("asks").children], pressed = i => asks.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
  let bot, wish = -1;
  asks.forEach((b, i) => b.addEventListener("click", () => { if (bot) bot.ask(i, true); else { wish = i; pressed(i); } }));
  new IntersectionObserver(async (all, watch) => {
    if (!seenNow(all)) return;
    watch.disconnect();
    try {
      const { start } = await import(new URL(canvas.dataset.src, document.baseURI));
      bot = await start(canvas, { calm, pressed, ready: () => canvas.closest(".bot").classList.add("on") });
      if (wish >= 0) bot.ask(wish, true);
    } catch { $("asks").hidden = true; $("asks").previousElementSibling.hidden = true; canvas.closest(".bot").querySelector("figcaption").textContent = "Unitree G1"; }
  }, { rootMargin: "500px" }).observe(canvas);
}

/* The trackpad */
if ($("pad")) {
const pad = $("pad"), area = pad.querySelector(".area"), finger = $("finger"), seg = $("seg"), hudText = $("hud-t"), hudIcon = $("hud-i");
const edges = Object.fromEntries([...pad.querySelectorAll(".edge")].map(e => [e.dataset.e, e]));
const level = { right: 9, left: 13, top: 4 };
const icons = {
  right: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  left: '<circle cx="12" cy="12" r="3.800"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600 18 18M6 18l1.400-1.400M16.600 7.400 18 6"/>',
  top: '<path d="M7 18a5 5 0 0 1 10 0M12 8V6M5.500 11 4 9.500M18.500 11 20 9.500M3 18h1M20 18h1"/>'
};
const calls = () => tr([["Mikrofon zapnutý", "Mikrofon vypnutý"], ["Kamera zapnutá", "Kamera vypnutá"], ["Ruka dole", "Ruka zvednutá"], ["Pozadí ostré", "Pozadí rozmazané"]],
  [["Microphone on", "Microphone off"], ["Camera on", "Camera off"], ["Hand down", "Hand raised"], ["Background clear", "Background blurred"]]);
const go = [
  [() => tr("Stáhnout Brinkpad", "Download Brinkpad"), "#2b6470", '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', "https://github.com/liborvyleta/Brinkpad/releases/latest"],
  [() => tr("Video", "Film"), "#e0304f", '<path d="M8 5.500v13l11-6.500Z"/>', "film"],
  [() => tr("Autonomní auto", "Self-driving car"), "#2460ff", '<path d="M4 16v-3.500l2.200-5.500h11.600L20 12.500V16ZM4 12.500h16M7 16v2.500M17 16v2.500"/>', "#car"],
  [() => "Termínovník", "#5b4fe0", '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.500h16M9 3.500v4M15 3.500v4"/>', "#terminovnik"],
  [() => "GitHub", "#22272e", '<path d="M9 8 5 12l4 4M15 8l4 4-4 4"/>', "https://github.com/liborvyleta"],
  [() => "LinkedIn", "#0a66c2", '<path d="M7 10.500V18M7 6.500v.100M11.500 18v-7.500M11.500 14c0-4.500 6-4.500 6 0v4"/>', "https://www.linkedin.com/in/libor-vyleta/"]
];
seg.innerHTML = "<i></i>".repeat(16);
$("strip-i").innerHTML = go.map(g => `<i style="--c:${g[1]}"><svg viewBox="0 0 24 24">${g[2]}</svg></i>`).join("");
const tiles = [...$("strip-i").children];
let pick = 0, called;

function light(name) { for (const k in edges) edges[k].classList.toggle("on", k === name); pad.classList.toggle("apps", name === "bottom"); }
function show(name) {
  light(name);
  hudIcon.style.display = ""; seg.style.display = ""; hudText.textContent = ""; called = null;
  hudIcon.innerHTML = icons[name];
  [...seg.children].forEach((s, i) => s.classList.toggle("f", i < level[name]));
  edges[name].setAttribute("aria-valuenow", level[name]);
  if (name === "left") $("dim").style.opacity = (16 - level.left) / 16 * .75;
  if (name === "top") pad.querySelector(".keys").style.opacity = .12 + level.top / 16 * .8;
}
function choose(i) {
  light("bottom"); pick = clamp(i, 0, go.length - 1);
  $("strip-t").textContent = go[pick][0]();
  tiles.forEach((t, k) => t.classList.toggle("f", k === pick));
}
function say(corner, on, icon) { light(""); called = [corner, on]; seg.style.display = "none"; hudText.textContent = calls()[corner][on]; hudIcon.innerHTML = icon; }
reword.push(() => { if (called) hudText.textContent = calls()[called[0]][called[1]]; if ($("strip-t").textContent) $("strip-t").textContent = go[pick][0](); });
function open() { const to = go[pick][3]; if (to === "film") play($("film")); else if (to[0] === "#") jump(to.slice(1)); else location.href = to; }
function touch(x, y) { finger.style.transform = `translate(${x}px,${y}px)`; finger.classList.add("show"); }

/* A slide moves the level by how far the finger went, as in the app */
let used = false, from = null;
const place = ev => { const b = pad.getBoundingClientRect(); touch(ev.clientX - b.left, ev.clientY - b.top); };
for (const [name, el] of Object.entries(edges)) {
  const up = name === "right" || name === "left";
  const begin = ev => {
    used = true; place(ev); from = { at: up ? ev.clientY : ev.clientX, level: level[name], pick };
    if (name === "bottom") slide(ev); else show(name);
  };
  const slide = ev => {
    place(ev);
    const b = el.getBoundingClientRect();
    if (name === "bottom") return choose(Math.floor((ev.clientX - b.left) / b.width * go.length));
    if (!from) return begin(ev);
    const moved = up ? (from.at - ev.clientY) / b.height : (ev.clientX - from.at) / b.width;
    const next = clamp(Math.round(from.level + moved * 18), 0, 16);
    if (next !== level[name]) level[name] = next;
    show(name);
  };
  el.addEventListener("pointerenter", ev => { if (ev.pointerType === "mouse") begin(ev); });
  el.addEventListener("pointerdown", ev => { el.setPointerCapture(ev.pointerId); begin(ev); });
  el.addEventListener("pointermove", slide);
  el.addEventListener("pointerup", ev => { from = null; if (ev.pointerType !== "mouse") finger.classList.remove("show"); if (name === "bottom") open(); });
  el.addEventListener("pointercancel", () => { from = null; finger.classList.remove("show"); });
  el.addEventListener("pointerleave", () => { from = null; finger.classList.remove("show"); });
  el.addEventListener("keydown", ev => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
    if (!step || name === "bottom") return;
    ev.preventDefault(); used = true; level[name] = clamp(level[name] + step, 0, 16); show(name);
  });
}
pad.querySelectorAll(".corner").forEach(b => b.addEventListener("click", () => {
  used = true; finger.classList.remove("show");
  const on = b.getAttribute("aria-pressed") !== "true";
  b.setAttribute("aria-pressed", on); say(b.dataset.c, +on, b.querySelector("svg").innerHTML);
}));
show("right");

/* Until someone touches it, the trackpad shows what it does */
if (!calm) {
  let seen = false, begun = 0;
  const steps = ["right", "left", "top", "bottom"], long = 3000;
  const demo = now => {
    if (used) { finger.classList.remove("show"); return; }
    if (!seen) { begun = 0; return; }
    begun ||= now;
    const t = (now - begun) / long, name = steps[Math.floor(t) % 4], k = t % 1, s = .5 - .5 * Math.cos(clamp((k - .08) / .8, 0, 1) * 6.283);
    const p = pad.getBoundingClientRect(), b = edges[name].getBoundingClientRect();
    if (name === "bottom") choose(Math.floor(s * 5.99)); else { level[name] = Math.round({ right: 5, left: 9, top: 2 }[name] + s * 7); show(name); }
    const along = .15 + s * .7;
    if (name === "right" || name === "left") touch(b.left - p.left + b.width * (name === "right" ? .7 : .3), b.bottom - p.top - b.height * along);
    else touch(b.left - p.left + b.width * along, b.top - p.top + b.height * (name === "top" ? .42 : .58));
    requestAnimationFrame(demo);
  };
  new IntersectionObserver(all => { const was = seen; seen = seenNow(all); if (seen && !was && !used) requestAnimationFrame(demo); }, { threshold: .5 }).observe(area);
}
}

/* Three moments from the test drives */
if ($("moments")) {
const moments = () => tr([
  ["Jede 7 km/h, za 10 m odbočuje vlevo", "Dostává pokyn odbočit vlevo", "Vidí stopku", "Zastavuje, zbývá 2,3 m", "Auto dojíždí ke stopce"],
  ["Stojí, za 10 m odbočuje vlevo", "Dostává pokyn odbočit vlevo", "Vidí semafory a dvě auta", "Drží auto na červenou", "Auto stojí na brzdě"],
  ["Stojí, za 140 m odbočuje vpravo", "Dostává pokyn jet po silnici", "Vidí člověka na silnici", "Nouzová brzda, člověk je 9 m daleko", "Auto stojí na brzdě"]
], [
  ["Doing 7 km/h, turning left in 10 m", "Told to turn left", "Sees a stop sign", "Stopping, 2.3 m to go", "The car rolls up to the sign"],
  ["Standing still, turning left in 10 m", "Told to turn left", "Sees the traffic lights and two cars", "Holds the car at the red light", "The car stands on the brake"],
  ["Standing still, turning right in 140 m", "Told to follow the road", "Sees a person on the road", "Emergency brake, the person is 9 m away", "The car stands on the brake"]
]);
const tabs = [...$("moments").children], views = [...$("drive").children], lines = [...$("flow").querySelectorAll("em")];
let moment = -1;
const tell = () => lines.forEach((l, k) => l.textContent = moments()[moment][k]);
tabs.forEach((b, i) => b.addEventListener("click", () => {
  moment = i;
  tabs.forEach((t, k) => t.setAttribute("aria-pressed", k === i));
  views.forEach((v, k) => v.hidden = k !== i);
  tell();
}));
reword.push(() => { if (moment >= 0) tell(); });
}

/* Darts: a game of 501, finished on a double */
if ($("board")) {
  const NS = "http://www.w3.org/2000/svg", board = $("board"), rest = $("rest"), slots = [...$("turn").children], note = $("note");
  const order = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const add = (tag, at, into = board) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return into.appendChild(e); };
  const pt = (r, deg) => { const a = deg * Math.PI / 180; return (r * Math.sin(a)).toFixed(2) + " " + (-r * Math.cos(a)).toFixed(2); };
  const wedge = (r1, r2, i) => { const a = i * 18 - 9, b = a + 18; return `M${pt(r1, a)}L${pt(r2, a)}A${r2} ${r2} 0 0 1 ${pt(r2, b)}L${pt(r1, b)}A${r1} ${r1} 0 0 0 ${pt(r1, a)}Z`; };
  const fields = {};
  add("circle", { r: 225, fill: "#1b1f27" });
  order.forEach((n, i) => {
    const dark = i % 2 === 0, plain = dark ? "#0b0d11" : "#efe7d2", ring = dark ? "#e0304f" : "#1c9a58";
    for (const [key, r1, r2, fill] of [["a", 15.9, 99, plain], ["T", 99, 107, ring], ["b", 107, 162, plain], ["D", 162, 170, ring]])
      fields[key + n] = add("path", { d: wedge(r1, r2, i), fill, stroke: "#8b93a3", "stroke-width": .7 });
    const [x, y] = pt(196, i * 18).split(" ");
    add("text", { x, y, fill: "#fff", "font-size": 25, "font-weight": 600, "text-anchor": "middle", dy: ".36em" }).textContent = n;
  });
  fields.b25 = add("circle", { r: 15.9, fill: "#1c9a58", stroke: "#8b93a3", "stroke-width": .7 });
  fields.D25 = add("circle", { r: 6.35, fill: "#e0304f", stroke: "#8b93a3", "stroke-width": .7 });
  const stuck = add("g", {});
  const miss = () => tr("Mimo", "Miss");
  const read = (x, y) => {
    const r = Math.hypot(x, y), n = order[Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360 / 18) % 20];
    if (r <= 6.35) return [50, "Bull", true, "D25"];
    if (r <= 15.9) return [25, "25", false, "b25"];
    if (r > 170) return [0, miss()];
    if (r >= 162) return [2 * n, "D" + n, true, "D" + n];
    if (r >= 99 && r <= 107) return [3 * n, "T" + n, false, "T" + n];
    return [n, "" + n, false, (r < 99 ? "a" : "b") + n];
  };
  let left = 501, before = 501, darts = 0, total = 0, over = false, message = () => "";
  const speak = f => { message = f; note.textContent = f(); };
  reword.push(() => { note.textContent = message(); slots.forEach(s => { if (/^Mi(mo|ss)$/.test(s.textContent)) s.textContent = miss(); }); });
  const hint = () => left === 50 ? tr("Trefte střed a máte vyhráno.", "Hit the bull to win.")
    : left <= 40 && left % 2 === 0 ? tr(`Trefte double ${left / 2} a máte vyhráno. Je to úzký pruh na okraji.`, `Hit double ${left / 2} to win, the thin ring at the edge.`) : "";
  const clear = () => { stuck.replaceChildren(); slots.forEach(s => { s.textContent = ""; s.className = ""; }); darts = 0; before = left; };
  const hit = (x, y) => {
    if (over) { left = 501; total = 0; over = false; clear(); }
    if (darts === 3) clear();
    const [pts, name, double, field] = read(x, y), dart = add("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, stuck);
    add("path", { class: "dart", d: "M0 0 13 22", stroke: "#fff", "stroke-width": 2.4, "stroke-linecap": "round" }, dart);
    add("path", { class: "dart", d: "M13 22 22 25 32 42 27 44 24 40 22 46 17 47 11 29Z", fill: "#2460ff", stroke: "#fff", "stroke-width": 1.6, "stroke-linejoin": "round" }, dart);
    add("circle", { class: "dart", r: 2.2, fill: "#fff" }, dart);
    if (field) { const f = fields[field]; f.classList.remove("hit"); f.getBoundingClientRect(); f.classList.add("hit"); }
    slots[darts].textContent = name; slots[darts].className = "f"; darts++; total++;
    const next = left - pts;
    if (next === 0 && double) { left = 0; over = true; speak(() => tr(`Vyhráli jste, celkem na ${total} šipek.`, `You win with ${total} darts.`)); }
    else if (next < 2) { left = before; darts = 3; speak(() => tr(`Přehozeno, vracíte se na ${left}. Hra musí skončit doublem přesně na nule.`, `Bust, back to ${left}. You have to finish on zero with a double.`)); }
    else { left = next; speak(() => (darts === 3 ? tr(`Za tři šipky ${before - left}. `, `${before - left} with three darts. `) : "") + hint()); }
    rest.textContent = left;
  };
  board.addEventListener("click", ev => { const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(board.getScreenCTM().inverse()); hit(p.x, p.y); });
  $("throw").addEventListener("click", () => {
    const now = over ? 501 : left, end = now === 50 ? 25 : now <= 40 && now % 2 === 0 ? now / 2 : 0;
    const aim = end === 25 ? [0, 0] : end ? [166, end] : now < 60 ? [130, now % 2 ? 1 : 2] : [103, 20];
    const a = order.indexOf(aim[1] || 20) * 18 * Math.PI / 180, off = () => (Math.random() + Math.random() + Math.random() - 1.5) * 26;
    hit(aim[0] * Math.sin(a) + off(), -aim[0] * Math.cos(a) + off());
  });
}

/* The row of projects goes round by itself, one card at a time, and never comes to an end: the cards that have left
   the screen join the other side. One card always waits on the left, so the row can go both ways.
   Only the visual order changes, the page itself keeps the cards in place. */
if ($("row")) {
  const row = $("row"), line = [...row.children], rest = $("rest-row");
  const step = () => line[1].offsetLeft - line[0].offsetLeft, at = () => Math.round(row.scrollLeft / step());
  // Called again with every scroll. The longer time is for a browser that leaves a slide out, the row must not wait for it.
  const rested = ms => { clearTimeout(quiet); quiet = setTimeout(settle, ms); };
  const lay = () => line.forEach((c, i) => c.style.order = i);
  let held = calm, near = false, down = false, quiet, timer, until = 0, goal = null;
  const slide = i => { goal = clamp(i, 0, Math.floor((row.scrollWidth - row.clientWidth) / step() + .01)); row.scrollTo({ left: goal * step(), behavior: calm ? "auto" : "smooth" }); rested(1200); };
  const settle = () => {
    if (down) return;
    const s = step(), k = at() - 1, left = row.scrollLeft - k * s;
    goal = null;
    if (k) { if (k > 0) line.push(...line.splice(0, k)); else line.unshift(...line.splice(k)); lay(); row.scrollTo({ left, behavior: "instant" }); }
    if (Math.abs(row.scrollLeft - s) > 2) slide(1);
  };
  const plan = ms => { clearTimeout(timer); if (!held && near && !document.hidden) timer = setTimeout(go, ms); };
  const go = () => {
    // Someone is choosing a card just now
    if (down || goal !== null || performance.now() < until || row.querySelector(":focus-visible")) return plan(600);
    slide(2); plan(3400);
  };
  const busy = ms => until = performance.now() + ms;
  const name = () => { rest.setAttribute("aria-label", held ? tr("Spustit posouvání", "Start moving") : tr("Zastavit posouvání", "Stop moving")); rest.querySelector("path").setAttribute("d", held ? "M4.500 2.500v11l9-5.500Z" : "M3.500 2.500h3v11h-3ZM9.500 2.500h3v11h-3Z"); };
  line.unshift(line.pop()); lay(); row.scrollTo({ left: step(), behavior: "instant" });
  $("steer").hidden = false; rest.hidden = calm;
  rest.addEventListener("click", () => { held = !held; name(); plan(300); });
  $("back").addEventListener("click", () => { busy(5000); slide((goal ?? at()) - 1); });
  $("next").addEventListener("click", () => { busy(5000); slide((goal ?? at()) + 1); });
  row.addEventListener("scroll", () => rested(140), { passive: true });
  row.addEventListener("wheel", ev => { if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) busy(3000); }, { passive: true });
  row.addEventListener("touchstart", () => down = true, { passive: true });
  for (const kind of ["touchend", "touchcancel"]) row.addEventListener(kind, ev => { down = ev.touches.length > 0; busy(3000); rested(140); }, { passive: true });
  row.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse" && (ev.movementX || ev.movementY)) busy(1500); });
  document.addEventListener("visibilitychange", () => plan(1500));
  new IntersectionObserver(all => { near = seenNow(all); plan(1500); }, { threshold: .3 }).observe(row);
  new ResizeObserver(() => rested(140)).observe(row);
  reword.push(name);
}

/* Films open over the page */
const player = $("player"), film = player.querySelector("video");
function play(link) {
  const src = link.href;
  if (film.src !== src) film.src = src;
  player.setAttribute("aria-label", link.dataset.film);
  player.showModal(); rollAll(); film.play().catch(() => {});
}
document.querySelectorAll("[data-film]").forEach(a => a.addEventListener("click", ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); play(a); }));
player.addEventListener("close", () => { film.pause(); rollAll(); });
player.addEventListener("click", ev => { if (ev.target === player) player.close(); });

/* Films run by themselves and without sound while they are on the screen */
const format = [["-av1.mp4", 'video/mp4; codecs="av01.0.08M.10"'], ["-hevc.mp4", 'video/mp4; codecs="hvc1.1.6.L93.B0"'], [".mp4"]].find(([, type]) => !type || film.canPlayType(type) === "probably")[0];
const reels = [...document.querySelectorAll(".poster")].map(frame => {
  const reel = frame.querySelector("video"), hold = frame.nextElementSibling.querySelector(".hold"), from = +reel.dataset.from || 0;
  let near = false, held = false;
  const load = () => { if (reel.src) return; reel.preload = "auto"; reel.src = reel.dataset.src + format; if (from) reel.addEventListener("loadedmetadata", () => reel.currentTime = from, { once: true }); };
  const roll = () => { if (near && !held && !player.open) { load(); reel.play().catch(() => {}); } else reel.pause(); };
  reel.addEventListener("error", () => { if (reel.src && !reel.src.endsWith("quiet.mp4")) { reel.src = reel.dataset.src + ".mp4"; roll(); } });
  reel.addEventListener("playing", () => { frame.classList.add("on", "run"); hold.hidden = false; });
  reel.addEventListener("pause", () => frame.classList.remove("run"));
  const name = () => hold.textContent = held ? tr("Pokračovat", "Resume") : tr("Pozastavit", "Pause");
  hold.addEventListener("click", () => { held = !held; name(); roll(); });
  reword.push(() => {
    name();
    if (!reel.src || reel.src.includes(reel.dataset.src)) return;
    // The film has words in it too, so the other one goes on from the same moment
    const at = reel.currentTime;
    frame.classList.remove("on");
    reel.addEventListener("loadedmetadata", () => reel.currentTime = at, { once: true });
    reel.src = reel.dataset.src + format;
    roll();
  });
  if (!calm && !navigator.connection?.saveData) {
    new IntersectionObserver((all, watch) => { if (seenNow(all)) { load(); watch.disconnect(); } }, { rootMargin: "700px" }).observe(frame);
    new IntersectionObserver(all => { near = seenNow(all); roll(); }, { threshold: .3 }).observe(frame);
  }
  return roll;
});
function rollAll() { reels.forEach(roll => roll()); }
}
