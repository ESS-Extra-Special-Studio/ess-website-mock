const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shot = new URLSearchParams(location.search).has("shot");
if (shot) document.body.classList.add("shot");
const pageParam = new URLSearchParams(location.search).get("page");
if (pageParam && !location.hash) location.hash = pageParam;

const mod = (id) => MODS.find((m) => m.id === id);
const tag = { companion: "Companion", development: "In development", planned: "Planned" };
const day = (d) => new Date(d + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const boot = () => {
  if (shot || still || sessionStorage.essBoot) {
    document.body.classList.add("ready");
    $("#boot")?.remove();
    return;
  }
  sessionStorage.essBoot = "1";
  requestAnimationFrame(() => document.body.classList.add("ready"));
  setTimeout(() => $("#boot")?.remove(), 2400);
};
boot();

const newsHtml = (items) => items.map((n) => `<li><details><summary><time datetime="${n.date}">${day(n.date)}</time><b>${n.title}</b></summary><p>${n.body}${n.to ? ` <a href="#mod-${n.to}">Open the mod</a>` : ""}</p></details></li>`).join("");
$("#homeNews").innerHTML = newsHtml(NEWS);

const spine = ["esl", "esc", "esh", "esn", "esg", "esb"].map((id) => {
  const m = mod(id);
  const inner = `<b>${m.name}</b><span>${m.short}</span><small>${tag[m.status] || "Shipped"}</small>`;
  return m.links.curseforge || m.links.github ? `<a href="#mod-${id}">${inner}</a>` : `<div>${inner}</div>`;
}).join("");
$("#homeSpine").innerHTML = spine;
$("#devSpine").innerHTML = spine;

$("#packs").innerHTML = PACKS.map((p) => `<a href="${p.href}"><b>${p.name}</b><span>Studio modpack on CurseForge.</span></a>`).join("");

const KINDS = {
  All: () => true,
  Minecraft: (m) => m.game === "minecraft",
  Dragonwilds: (m) => m.game === "dragonwilds",
  Stations: (m) => m.group === "station",
  Stack: (m) => m.group === "stack"
};
let kind = "All";
const card = (m) => `<a class="mod" href="#mod-${m.id}">${m.icon ? `<img src="${m.icon}" alt="">` : `<span class="fallback"></span>`}<div><h3>${m.name}</h3><p>${m.short}</p>${tag[m.status] ? `<span class="tag">${tag[m.status]}</span>` : ""}</div></a>`;
const list = () => {
  const q = $("#find").value.trim().toLowerCase();
  const ms = MODS.filter((m) => KINDS[kind](m) && m.name.toLowerCase().includes(q));
  $("#grid").innerHTML = ms.map(card).join("");
  $("#empty").hidden = ms.length > 0;
  const packsOn = kind === "All" || kind === "Minecraft";
  const packs = PACKS.filter((p) => p.name.toLowerCase().includes(q));
  $("#packs").innerHTML = packs.map((p) => `<a href="${p.href}"><b>${p.name}</b><span>Studio modpack on CurseForge.</span></a>`).join("");
  $("#packs").hidden = !packsOn || (q.length > 0 && packs.length === 0);
  $$("#chips button").forEach((b) => b.setAttribute("aria-pressed", b.textContent === kind));
};
$("#chips").innerHTML = Object.keys(KINDS).map((k) => `<button type="button">${k}</button>`).join("");
$("#chips").onclick = (e) => { if (e.target.tagName === "BUTTON") { kind = e.target.textContent; list(); } };
$("#find").oninput = list;
list();

const detail = (m) => {
  const links = [["curseforge", "CurseForge"], ["modrinth", "Modrinth"], ["github", "GitHub"]]
    .filter(([k]) => m.links[k])
    .map(([k, label], i) => `<a class="btn ${i ? "ghost" : ""}" href="${m.links[k]}">${label}</a>`)
    .join("") || `<a class="btn" href="https://discord.gg/dhnAuhNMQH">Ask on Discord</a>`;
  const shots = (m.shots || []).map((s) => `<img src="${s.src}" alt="${s.alt}">`).join("");
  const details = (m.details || []).map((d) => `<li>${d}</li>`).join("");
  $("#modView").innerHTML = `<div class="wrap"><a class="back" href="#mods">All mods</a>
    <div class="detail">
      <div class="pic">${m.icon ? `<img src="${m.icon}" alt="">` : ""}</div>
      <div>
        <p class="kicker${m.game === "dragonwilds" ? "" : " blue"}">${m.game === "dragonwilds" ? "Dragonwilds" : "Minecraft"}</p>
        <h1>${m.name}</h1>
        <p class="lede">${m.long}</p>
        <div class="acts">${links}</div>
        <dl class="spec">
          ${m.versions ? `<dt>Versions</dt><dd>${m.versions}</dd>` : ""}
          ${m.loaders ? `<dt>Runs on</dt><dd>${m.loaders}</dd>` : ""}
          ${tag[m.status] ? `<dt>Status</dt><dd>${tag[m.status]}</dd>` : ""}
        </dl>
        ${details ? `<ul>${details}</ul>` : ""}
      </div>
    </div>
    ${shots ? `<div class="shots">${shots}</div>` : ""}
  </div>`;
};

$$("[data-rail]").forEach((box) => {
  const stations = STATIONS.map(mod);
  box.innerHTML = `<div class="cover">${stations.map((m) => `<img src="${m.icon}" alt="${m.name}">`).join("")}</div>
    <div class="rail-side">
      <div class="tune"><button type="button" aria-label="Previous station">‹</button><strong></strong><button type="button" aria-label="Next station">›</button></div>
      <div class="track" role="slider" aria-label="Station rail" tabindex="0"><i></i></div>
      <div class="dots">${stations.map((m) => `<button type="button" aria-label="${m.name}"></button>`).join("")}</div>
      <div class="acts"><a class="btn" data-get>Get this station</a><a class="btn ghost" data-more>About the pack</a></div>
    </div>`;
  let i = 0;
  const knob = $(".track i", box);
  const set = (n) => {
    i = (n + stations.length) % stations.length;
    const m = stations[i];
    $$(".cover img", box).forEach((img, k) => img.classList.toggle("on", k === i));
    $$(".dots button", box).forEach((b, k) => b.classList.toggle("on", k === i));
    $("strong", box).textContent = m.name;
    const left = 8 + (i / (stations.length - 1)) * (box.querySelector(".track").clientWidth - 54);
    knob.style.left = `${Math.max(8, left)}px`;
    $("[data-get]", box).href = m.links.curseforge;
    $("[data-more]", box).href = `#mod-${m.id}`;
  };
  const fromX = (x) => {
    const r = $(".track", box).getBoundingClientRect();
    set(Math.round(((x - r.left) / r.width) * (stations.length - 1)));
  };
  $(".track", box).onpointerdown = (e) => { fromX(e.clientX); $(".track", box).setPointerCapture(e.pointerId); };
  $(".track", box).onpointermove = (e) => { if (e.buttons) fromX(e.clientX); };
  $$(".tune button", box)[0].onclick = () => set(i - 1);
  $$(".tune button", box)[1].onclick = () => set(i + 1);
  $$(".dots button", box).forEach((b, k) => b.onclick = () => set(k));
  set(0);
  box._sync = () => set(i);
  addEventListener("resize", () => set(i));
});

const menu = $("#menu");
const burger = $("#burger");
burger.onclick = () => {
  const open = !menu.classList.contains("open");
  menu.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", open);
};

const pages = ["home", "mods", "mod", "music", "shop", "developers", "studio", "help"];
let first = true;
const go = () => {
  let hash = location.hash.slice(1) || "home";
  const current = mod(hash.startsWith("mod-") ? hash.slice(4) : "");
  let page = current ? "mod" : hash;
  if (!pages.includes(page)) page = "home";
  const apply = () => {
    if (current) detail(current);
    $$("[data-page]").forEach((el) => { el.hidden = el.dataset.page !== page; });
    $$("#menu a[href^='#']").forEach((a) => {
      const on = a.getAttribute("href") === "#" + (current ? "mods" : page);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    menu.classList.remove("open");
    if (!first) scrollTo(0, 0);
    first = false;
    $$("[data-rail]").forEach((box) => box._sync && box._sync());
  };
  if (first || still || shot) apply();
  else {
    document.body.classList.add("switching");
    setTimeout(apply, 180);
    setTimeout(() => document.body.classList.remove("switching"), 560);
  }
};
addEventListener("hashchange", go);
go();

if (!still) {
  const photo = $("#heroPhoto img");
  addEventListener("pointermove", (e) => {
    if (!photo || $("[data-page='home']").hidden) return;
    const x = (e.clientX / innerWidth - 0.5) * 12;
    const y = (e.clientY / innerHeight - 0.5) * 8;
    photo.style.transform = `scale(1.08) translate(${x}px, ${y}px)`;
  }, { passive: true });
}
