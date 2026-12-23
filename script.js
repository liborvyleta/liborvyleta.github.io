"use strict";
{
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cs = document.documentElement.lang === "cs", tr = (a, b) => cs ? a : b;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Sprayed colour: dots get rarer with the distance from each spot.
   data-spots holds x, y, reach and strength, the first three as a share of the box. */
const seeded = s => () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
function spray(cv) {
  const box = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (!box.width) return;
  cv.width = box.width * dpr; cv.height = box.height * dpr;
  const c = cv.getContext("2d"), rnd = seeded(7), narrow = innerWidth <= 700;
  c.scale(dpr, dpr);
  const [x, y, reach, power] = (narrow && cv.dataset.narrow || cv.dataset.spots).split(",").map(Number);
  const r = reach * Math.max(box.width, box.height), n = Math.min(90000, r * r * .13 * power);
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, d = Math.abs(rnd() + rnd() + rnd() - 1.5) / 1.5 * r;
    const px = x * box.width + Math.cos(a) * d, py = y * box.height + Math.sin(a) * d * .9;
    if (px < 0 || py < 0 || px > box.width || py > box.height) continue;
    const light = !cv.dataset.c && d < r * .5 && rnd() < .42, s = .7 + rnd() * 1.1;
    c.globalAlpha = light ? .35 + rnd() * .4 : .35 + rnd() * .55;
    c.fillStyle = light ? "#fff" : cv.dataset.c || "#2460ff";
    c.fillRect(px, py, s, s);
  }
}
const sprays = [...document.querySelectorAll(".spray")];
let width = 0, wait;
const redraw = () => { if (innerWidth !== width) { width = innerWidth; sprays.forEach(spray); } };
redraw();
addEventListener("load", () => sprays.forEach(spray));
addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(redraw, 150); });

/* Links inside the page only scroll, the address stays clean */
const jump = id => {
  const el = id && $(id);
  if (!el) return scrollTo({ top: 0 });
  el.scrollIntoView();
  el.tabIndex = -1; el.focus({ preventScroll: true });
};
document.addEventListener("click", ev => {
  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
  const a = ev.target.closest('a[href^="#"], #home-link');
  if (a) { ev.preventDefault(); jump(a.hash.slice(1)); }
});
if (location.hash) addEventListener("load", () => setTimeout(() => history.replaceState(null, "", location.pathname + location.search), 100));

/* In full screen, Safari on the Mac can draw its tab strip over the top of the page. The menu stays below it. */
if (/^Apple/.test(navigator.vendor) && !navigator.maxTouchPoints) {
  const fit = () => document.documentElement.classList.toggle("low", outerWidth >= screen.width && outerHeight >= screen.availHeight);
  fit(); addEventListener("resize", fit);
}

/* The arrow drives the route once and draws it on the way */
if (!calm) {
  const route = $("route"), arrow = $("car-arrow"), len = route.getTotalLength(), time = 3800;
  let start;
  route.style.strokeDasharray = len;
  const drive = now => {
    start ??= now;
    const t = Math.min(1, (now - start) / time), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, at = e * len;
    const p = route.getPointAtLength(at), q = route.getPointAtLength(Math.max(0, at - 6)), f = route.getPointAtLength(Math.min(len, at + 6));
    route.style.strokeDashoffset = len - at;
    arrow.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${Math.atan2(f.y - q.y, f.x - q.x) * 57.296})`);
    if (t < 1) requestAnimationFrame(drive); else route.style.strokeDasharray = "";
  };
  requestAnimationFrame(drive);
}

/* The robot passes what you ask for. Until someone asks, it shows how by itself. */
{
  const things = [...document.querySelectorAll(".thing")], asks = [...$("asks").children], see = $("r-see"), eyes = $("r-eyes"), head = $("r-head");
  const homes = [104, 196, 288], tray = 545, floor = 508, hand = 76, low = floor - hand, high = 338, L = 176;
  const at = homes.map(x => ({ x, y: floor })), grip = { x: 196, y: high, open: 1 };
  let held = -1, plan = [], step = null, mine = false, seen = false, turn = 0, rest = 0;
  /* Shoulder and hand are known, the elbow follows from two equal lengths */
  const limb = (g, sx, sy, x, y, side, open) => {
    const d = Math.min(Math.hypot(x - sx, y - sy), 2 * L - 1), a = Math.atan2(y - sy, x - sx) + side * Math.acos(d / 2 / L);
    const ex = sx + L * Math.cos(a), ey = sy + L * Math.sin(a), line = `M${sx} ${sy}L${ex.toFixed(1)} ${ey.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`, s = 38 + 13 * open;
    g.innerHTML = `<path class="f" d="M${x - s + 4} ${y + 34}V${y + 88}M${x + s - 4} ${y + 34}V${y + 88}M${x - s + 4} ${y + 34}H${x + s - 4}M${x} ${y}V${y + 34}"/><path class="o" d="${line}"/><path class="i" d="${line}"/><circle cx="${sx}" cy="${sy}" r="11"/><circle cx="${ex}" cy="${ey}" r="11"/><circle cx="${x}" cy="${y}" r="11"/>`;
  };
  const draw = target => {
    limb($("r-arm"), 280, 262, grip.x, grip.y, 1, grip.open);
    if (held >= 0) at[held] = { x: grip.x, y: grip.y + hand };
    things.forEach((t, i) => t.setAttribute("transform", `translate(${at[i].x} ${at[i].y})`));
    const look = clamp((grip.x - 380) / 25, -11, 11);
    eyes.setAttribute("transform", `translate(${look} 7)`); head.setAttribute("transform", `translate(${look * .5} 0)`);
    see.setAttribute("opacity", target >= 0 ? 1 : 0);
    if (target >= 0) see.setAttribute("transform", `translate(${at[target].x} ${at[target].y})`);
  };
  const go = (i, x, y, open, ms, then) => ({ i, x, y, open, ms, then });
  const take = i => [go(i, at[i].x, high, 1, 620), go(i, at[i].x, low, 1, 420), go(i, at[i].x, low, 0, 200, () => held = i), go(i, at[i].x, high, 0, 380)];
  const put = (i, x) => [go(i, x, high, 0, 760), go(i, x, low, 0, 420), go(i, x, low, 1, 200, () => { held = -1; at[i] = { x, y: floor }; }), go(i, x, high, 1, 360)];
  const served = () => at.findIndex((p, i) => p.x === tray && i !== held);
  /* A new wish counts at once: whatever is in the hand or on the tray goes back first */
  const ask = i => {
    const back = served(), give = i !== back;
    asks.forEach((b, k) => b.setAttribute("aria-pressed", give && k === i));
    plan = grip.y > high + 9 ? [go(held, grip.x, high, held < 0 ? 1 : 0, 300)] : [];
    if (held >= 0) plan.push(...put(held, held === i ? tray : homes[held]));
    else if (back >= 0) plan.push(...take(back), ...put(back, homes[back]));
    if (give && held !== i) plan.push(...take(i), ...put(i, tray));
    step = null;
  };
  const run = now => {
    if (!seen) { step = step && { ...step, from: { ...grip }, begun: 0 }; return; }
    if (!step && plan.length) step = { ...plan.shift(), from: { ...grip }, begun: 0 };
    if (step) {
      step.begun ||= now;
      const t = clamp((now - step.begun) / step.ms, 0, 1), e = t * t * (3 - 2 * t);
      for (const k of ["x", "y", "open"]) grip[k] = step.from[k] + (step[k] - step.from[k]) * e;
      draw(step.i);
      if (t === 1) { step.then?.(); step = null; rest = now; }
    } else { draw(-1); if (!mine && now - rest > 900) ask(turn++ % 3); }
    requestAnimationFrame(run);
  };
  asks.forEach((b, i) => b.addEventListener("click", () => {
    mine = true;
    if (calm) { const on = served() !== i; at.forEach((p, k) => p.x = on && k === i ? tray : homes[k]); draw(-1); }
    ask(i);
    if (calm) asks.forEach((o, k) => o.setAttribute("aria-pressed", at[k].x === tray));
  }));
  limb($("r-rest"), 480, 262, 676, 432, -1, 0);
  draw(-1);
  if (!calm) new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(run); }, { threshold: .3 }).observe($("robot"));
}

/* The trackpad */
const pad = $("pad"), area = pad.querySelector(".area"), finger = $("finger"), seg = $("seg"), hudText = $("hud-t"), hudIcon = $("hud-i");
const edges = Object.fromEntries([...pad.querySelectorAll(".edge")].map(e => [e.dataset.e, e]));
const level = { right: 9, left: 13, top: 4 };
const icons = {
  right: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  left: '<circle cx="12" cy="12" r="3.800"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600 18 18M6 18l1.400-1.400M16.600 7.400 18 6"/>',
  top: '<path d="M7 18a5 5 0 0 1 10 0M12 8V6M5.500 11 4 9.500M18.500 11 20 9.500M3 18h1M20 18h1"/>'
};
const calls = tr([["Mikrofon zapnutý", "Mikrofon vypnutý"], ["Kamera zapnutá", "Kamera vypnutá"], ["Ruka dole", "Ruka zvednutá"], ["Pozadí ostré", "Pozadí rozmazané"]],
  [["Microphone on", "Microphone off"], ["Camera on", "Camera off"], ["Hand down", "Hand raised"], ["Background clear", "Background blurred"]]);
const go = [
  [tr("Stáhnout Brinkpad", "Download Brinkpad"), "#2b6470", '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', "https://github.com/liborvyleta/Brinkpad/releases/latest"],
  [tr("Video", "Film"), "#e0304f", '<path d="M8 5.500v13l11-6.500Z"/>', "film"],
  [tr("Autonomní auto", "Self-driving car"), "#2460ff", '<path d="M4 16v-3.500l2.200-5.500h11.600L20 12.500V16ZM4 12.500h16M7 16v2.500M17 16v2.500"/>', "#car"],
  ["Termínovník", "#5b4fe0", '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.500h16M9 3.500v4M15 3.500v4"/>', "#terminovnik"],
  ["GitHub", "#22272e", '<path d="M9 8 5 12l4 4M15 8l4 4-4 4"/>', "https://github.com/liborvyleta"],
  ["LinkedIn", "#0a66c2", '<path d="M7 10.500V18M7 6.500v.100M11.500 18v-7.500M11.500 14c0-4.500 6-4.500 6 0v4"/>', "https://www.linkedin.com/in/libor-vyleta/"]
];
seg.innerHTML = "<i></i>".repeat(16);
$("strip-i").innerHTML = go.map(g => `<i style="--c:${g[1]}"><svg viewBox="0 0 24 24">${g[2]}</svg></i>`).join("");
const tiles = [...$("strip-i").children];
let pick = 0;

function light(name) { for (const k in edges) edges[k].classList.toggle("on", k === name); pad.classList.toggle("apps", name === "bottom"); }
function show(name) {
  light(name);
  hudIcon.style.display = ""; seg.style.display = ""; hudText.textContent = "";
  hudIcon.innerHTML = icons[name];
  [...seg.children].forEach((s, i) => s.classList.toggle("f", i < level[name]));
  edges[name].setAttribute("aria-valuenow", level[name]);
  if (name === "left") $("dim").style.opacity = (16 - level.left) / 16 * .75;
  if (name === "top") pad.querySelector(".keys").style.opacity = .12 + level.top / 16 * .8;
}
function choose(i) {
  light("bottom"); pick = clamp(i, 0, go.length - 1);
  $("strip-t").textContent = go[pick][0];
  tiles.forEach((t, k) => t.classList.toggle("f", k === pick));
}
function say(text, icon) { light(""); seg.style.display = "none"; hudText.textContent = text; hudIcon.innerHTML = icon; }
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
  b.setAttribute("aria-pressed", on); say(calls[b.dataset.c][+on], b.querySelector("svg").innerHTML);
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
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was && !used) requestAnimationFrame(demo); }, { threshold: .5 }).observe(area);
}

/* Three moments from the test drives */
const moments = tr([
  ["Jede 7 km/h, za 10 m odbočuje vlevo", "Dostává pokyn odbočit vlevo", "Vidí stopku", "Zastavuje, zbývá 2,3 m", "Auto dojíždí ke stopce"],
  ["Stojí, za 10 m odbočuje vlevo", "Dostává pokyn odbočit vlevo", "Vidí semafory a dvě auta", "Drží auto na červenou", "Auto stojí na brzdě"],
  ["Stojí, za 140 m odbočuje vpravo", "Dostává pokyn jet po silnici", "Vidí člověka na silnici", "Nouzová brzda, člověk je 9 m daleko", "Auto stojí na brzdě"]
], [
  ["Doing 7 km/h, turning left in 10 m", "Told to turn left", "Sees a stop sign", "Stopping, 2.3 m to go", "The car rolls up to the sign"],
  ["Standing still, turning left in 10 m", "Told to turn left", "Sees the traffic lights and two cars", "Holds the car at the red light", "The car stands on the brake"],
  ["Standing still, turning right in 140 m", "Told to follow the road", "Sees a person on the road", "Emergency brake, the person is 9 m away", "The car stands on the brake"]
]);
const tabs = [...$("moments").children], views = [...$("drive").children], lines = [...$("flow").querySelectorAll("em")];
tabs.forEach((b, i) => b.addEventListener("click", () => {
  tabs.forEach((t, k) => t.setAttribute("aria-pressed", k === i));
  views.forEach((v, k) => v.hidden = k !== i);
  lines.forEach((l, k) => l.textContent = moments[i][k]);
}));

/* Darts: a game of 501, finished on a double */
{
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
  const read = (x, y) => {
    const r = Math.hypot(x, y), n = order[Math.round((Math.atan2(x, -y) * 180 / Math.PI + 360) % 360 / 18) % 20];
    if (r <= 6.35) return [50, "Bull", true, "D25"];
    if (r <= 15.9) return [25, "25", false, "b25"];
    if (r > 170) return [0, tr("Mimo", "Miss")];
    if (r >= 162) return [2 * n, "D" + n, true, "D" + n];
    if (r >= 99 && r <= 107) return [3 * n, "T" + n, false, "T" + n];
    return [n, "" + n, false, (r < 99 ? "a" : "b") + n];
  };
  let left = 501, before = 501, darts = 0, total = 0, over = false;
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
    if (next === 0 && double) { left = 0; over = true; note.textContent = tr(`Vyhráli jste, celkem na ${total} šipek.`, `You win with ${total} darts.`); }
    else if (next < 2) { left = before; darts = 3; note.textContent = tr(`Přehozeno, vracíte se na ${left}. Hra musí skončit doublem přesně na nule.`, `Bust, back to ${left}. You have to finish on zero with a double.`); }
    else { left = next; note.textContent = (darts === 3 ? tr(`Za tři šipky ${before - left}. `, `${before - left} with three darts. `) : "") + hint(); }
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

/* Films open over the page */
const player = $("player"), film = player.querySelector("video");
function play(link) {
  const src = link.href;
  if (film.src !== src) film.src = src;
  player.setAttribute("aria-label", link.dataset.film);
  player.showModal(); roll(); film.play().catch(() => {});
}
document.querySelectorAll("[data-film]").forEach(a => a.addEventListener("click", ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); play(a); }));
player.addEventListener("close", () => { film.pause(); roll(); });
player.addEventListener("click", ev => { if (ev.target === player) player.close(); });

/* The car film runs by itself and without sound while it is on the screen */
const reel = $("reel"), hold = $("hold"), frame = reel.parentElement;
let near = false, held = false;
function roll() {
  if (near && !held && !player.open) {
    if (!reel.src) { reel.src = reel.dataset.src; reel.addEventListener("loadedmetadata", () => reel.currentTime = 1.1, { once: true }); }
    reel.play().catch(() => {});
  } else reel.pause();
}
if (!calm && !navigator.connection?.saveData) new IntersectionObserver(([e]) => { near = e.isIntersecting; roll(); }, { threshold: .35 }).observe(frame);
reel.addEventListener("playing", () => { frame.classList.add("on", "run"); hold.hidden = false; });
reel.addEventListener("pause", () => frame.classList.remove("run"));
hold.addEventListener("click", () => { held = !held; hold.textContent = held ? tr("Pokračovat", "Resume") : tr("Pozastavit", "Pause"); roll(); });
}
