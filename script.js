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
  let motor = null;
  let launched = false;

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

    // Lyden må først starte her, efter trykket.
    motor = createEngine();
    if (motor) {
      motor.volume(0.4, 0.25);
      motor.rev([[0.35, 1700], [1.6, 900]]);
      setTimeout(() => motor.volume(0.14, 2.5), 1800);
    } else {
      $("mute").hidden = true;
    }

    show("intro");
    await wait(400);
    for (const line of lines) {
      line.classList.add("is-on");
      await wait(LINJE);
    }

    show("tacho");
    motor?.volume(0.5, 0.4);
    motor?.rev(TACHO_RPM);
    await wait(TACHO);

    show("lights");
    await wait(600);
    for (const [i, lamp] of lamps.entries()) {
      lamp.classList.add("is-on");
      motor?.rev([[0.12, 3400 + i * 700], [0.6, 3100 + i * 700]]);
      await wait(LAMPE);
    }
    await wait(500);
    lamps.forEach((lamp) => lamp.classList.remove("is-on"));
    launched = true;
    motor?.rev([[0.25, 7800], [0.35, 5200], [0.9, 7600], [1.0, 5600], [1.9, 7400]]);
    await wait(450);

    reveal();
  }

  function reveal() {
    clearTimeout(timer);
    controls.inert = true;
    controls.classList.remove("is-on");
    motor?.stop(launched ? 2.4 : 0.7);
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

  $("mute").addEventListener("click", (event) => {
    const muted = event.currentTarget.getAttribute("aria-pressed") !== "true";
    event.currentTarget.setAttribute("aria-pressed", muted);
    event.currentTarget.textContent = muted ? "Slå lyd til" : "Slå lyd fra";
    motor?.mute(muted);
  });
}

/* Nålens sweep i style.css (@keyframes rev) omsat til omdrejninger.
   [sekunder efter start, omdr./min] */
const TACHO_RPM = [
  [0.15, 900], [0.47, 1000], [0.8, 3300], [1.12, 1400], [2.2, 7600], [2.31, 7330],
  [2.42, 7630], [2.53, 7370], [2.63, 7630], [2.74, 7400], [2.85, 7600], [3.3, 1300],
];

/* Motorlyden laves i browseren, så der er ingen lydfil at hente. */
function createEngine() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const now = () => ctx.currentTime;

  const master = ctx.createGain();
  const muteGain = ctx.createGain();
  const level = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const shaper = ctx.createWaveShaper();
  const low = ctx.createGain();
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  const wobble = ctx.createOscillator();
  const wobbleDepth = ctx.createGain();

  master.gain.value = 0;
  filter.type = "lowpass";
  filter.Q.value = 2;
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / 1023) * 2 - 1) * 3);
  shaper.curve = curve;
  a.type = "sawtooth";
  b.type = "square";
  low.gain.value = 0.6;
  wobble.frequency.value = 9;
  wobbleDepth.gain.value = 0.12;

  a.connect(shaper);
  b.connect(low).connect(shaper);
  shaper.connect(filter).connect(level).connect(master).connect(muteGain).connect(ctx.destination);
  wobble.connect(wobbleDepth).connect(level.gain);

  // Hver motorværdi følger omdrejningstallet.
  const params = [
    [a.frequency, (rpm) => rpm / 15],
    [b.frequency, (rpm) => rpm / 30],
    [filter.frequency, (rpm) => 250 + rpm / 3],
    [level.gain, (rpm) => 0.35 + (0.65 * rpm) / 8000],
  ];
  const hold = (param) => {
    const value = param.value;
    param.cancelScheduledValues(now());
    param.setValueAtTime(value, now());
  };
  params.forEach(([param, f]) => param.setValueAtTime(f(300), now()));
  [a, b, wobble].forEach((osc) => osc.start());
  ctx.resume();

  const pause = () => (document.hidden ? ctx.suspend() : ctx.resume());
  document.addEventListener("visibilitychange", pause);

  return {
    rev(points) {
      const t0 = now();
      params.forEach(([param, f]) => {
        hold(param);
        points.forEach(([t, rpm]) => param.linearRampToValueAtTime(f(rpm), t0 + t));
      });
    },
    volume(value, seconds) {
      hold(master.gain);
      master.gain.linearRampToValueAtTime(value, now() + seconds);
    },
    mute(on) {
      muteGain.gain.setTargetAtTime(on ? 0 : 1, now(), 0.05);
    },
    stop(seconds) {
      this.volume(0, seconds);
      document.removeEventListener("visibilitychange", pause);
      setTimeout(() => ctx.close(), seconds * 1000 + 300);
    },
  };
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
