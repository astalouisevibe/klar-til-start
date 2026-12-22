/* ------------------------------------------------------------------
   RET HER: skift teksten mellem anførselstegnene, inkl. de kantede
   parenteser. Resten af filen behøver du ikke røre.
------------------------------------------------------------------- */
const TEKST = {
  navn: "Theo",
  frist: "1. februar 2027",
};

/* Intro-linjerne, én ad gangen. */
const INTRO = [
  "Godt gået, skat",
  "Du løste gåden…",
  "…og så er du endelig her",
  "Du har vist fortjent noget godt",
  "Det ville være synd…",
  "…hvis det hele bare var for et par sokker",
  "Spænd sikkerhedsselen",
];
/* ---------------------------------------------------------------- */

/* Tider i millisekunder. LINJE og TACHO følger animationerne i style.css. */
const LINJE = 2600;
const TACHO = 3000;
const LAMPE = 700;
const REVEAL = 3800;

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

document.querySelectorAll("[data-text]").forEach((el) => {
  el.textContent = TEKST[el.dataset.text];
});

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reducedMotion) {
  // CSS skjuler introen og viser alt indhold med det samme.
  $("stage").remove();
} else {
  setUpIntro();
  revealOnScroll();
}

function setUpIntro() {
  const stage = $("stage");
  const main = $("main");
  const skip = $("skip");
  const controls = $("controls");
  const lamps = [...document.querySelectorAll(".lamp")];
  let timer;

  history.scrollRestoration = "manual";
  scrollTo(0, 0);
  root.classList.add("locked");
  main.inert = true;
  controls.inert = true;

  const lines = INTRO.map((text) => {
    const p = document.createElement("p");
    p.textContent = text;
    $("intro").append(p);
    return p;
  });
  drawDial();

  // Springes introen over, ryddes timeren, og forløbet stopper her.
  const wait = (ms) => new Promise((done) => { timer = setTimeout(done, ms); });

  const show = (id) => {
    stage.querySelectorAll(".scene").forEach((s) => s.classList.toggle("is-on", s.id === id));
  };

  async function play() {
    $("start").disabled = true;
    controls.inert = false;
    controls.classList.add("is-on");

    show("intro");
    await wait(400);
    for (const line of lines) {
      line.classList.add("is-on");
      await wait(LINJE);
    }

    show("tacho");
    await wait(TACHO);

    show("lights");
    await wait(600);
    for (const lamp of lamps) {
      lamp.classList.add("is-on");
      await wait(LAMPE);
    }
    await wait(500);
    lamps.forEach((lamp) => lamp.classList.remove("is-on"));
    await wait(450);

    reveal();
  }

  function reveal() {
    clearTimeout(timer);
    controls.inert = true;
    controls.classList.remove("is-on");
    show(null);
    stage.classList.add("is-open");
    root.classList.add("revealed");

    setTimeout(() => {
      stage.remove();
      main.inert = false;
      root.classList.remove("locked");
      $("title").focus({ preventScroll: true });
    }, REVEAL);
  }

  $("start").addEventListener("click", play, { once: true });
  skip.addEventListener("click", reveal, { once: true });
}

/* Omdrejningstæller: 0-8 over 240 grader, rødt felt fra 6,5. */
function drawDial() {
  const point = (value, radius) => {
    const a = ((value * 30 - 120) * Math.PI) / 180;
    return [150 + radius * Math.sin(a), 150 - radius * Math.cos(a)].map((n) => n.toFixed(1));
  };
  const arc = (from, to, r, cls) =>
    `<path class="${cls}" d="M${point(from, r)} A${r} ${r} 0 ${to - from > 6 ? 1 : 0} 1 ${point(to, r)}"/>`;

  let svg = arc(0, 6.5, 138, "d-arc") + arc(6.5, 8, 138, "d-red");
  for (let i = 0; i <= 40; i++) {
    const v = i / 5;
    const major = i % 5 === 0;
    const [x1, y1] = point(v, 130);
    const [x2, y2] = point(v, major ? 112 : 121);
    svg += `<line class="${v >= 6.5 ? "d-red" : "d-tick"}${major ? " d-major" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    if (major) {
      const [x, y] = point(v, 92);
      svg += `<text class="${v >= 6.5 ? "d-num d-num-red" : "d-num"}" x="${x}" y="${y}">${v}</text>`;
    }
  }
  svg += '<text class="d-unit" x="150" y="222">omdr./min × 1000</text>';
  $("dial-svg").innerHTML = svg;
}

function revealOnScroll() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".rise").forEach((el) => observer.observe(el));
}
