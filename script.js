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

/* Wavy edge of the round button */
{
  let d = "";
  for (let i = 0; i <= 360; i += 2) {
    const a = i * Math.PI / 180, r = 93 + 5 * Math.cos(a * 22);
    d += (i ? "L" : "M") + (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1);
  }
  $("scallop").setAttribute("d", d + "Z");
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
function open() { const to = go[pick][3]; if (to === "film") play(); else location.href = to; }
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

/* The film opens over the page */
const player = $("player"), film = player.querySelector("video");
function play() { player.showModal(); film.play().catch(() => {}); }
$("film").addEventListener("click", ev => { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); play(); });
player.addEventListener("close", () => film.pause());
player.addEventListener("click", ev => { if (ev.target === player) player.close(); });
}
