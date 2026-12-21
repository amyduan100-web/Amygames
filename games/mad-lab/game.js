// Mad Lab — real experiments, done step by step the way you'd really do them.
// Measure it, add it, stir it, then hope it doesn't hit the ceiling.
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.madlab.save.v2";
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const money = (n) => (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2));
  const shuffle = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const el = (tag, cls, html) => {
    const d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  };

  // ---------- the ladder ----------
  const LABS = [
    { icon: "📦", name: "Bedroom floor", cost: 0, bg: "linear-gradient(#2b3a4d,#18222e)" },
    { icon: "🌿", name: "Garden table", cost: 20, bg: "linear-gradient(#2f4a35,#18261d)" },
    { icon: "🛖", name: "The shed", cost: 60, bg: "linear-gradient(#4a3a2c,#241d16)" },
    { icon: "🚗", name: "Garage", cost: 150, bg: "linear-gradient(#39404a,#1d2229)" },
    { icon: "🕳️", name: "Basement", cost: 400, bg: "linear-gradient(#2a3242,#12171f)" },
    { icon: "🔬", name: "Real lab", cost: 900, bg: "linear-gradient(#1e3247,#0b141c)" },
  ];

  const HOUSES = [
    { icon: "🛏️", name: "Tiny bedroom", cost: 0 },
    { icon: "🏠", name: "Little house", cost: 120 },
    { icon: "🏡", name: "Big house", cost: 400 },
    { icon: "🏰", name: "Mansion", cost: 1200 },
  ];

  const TIERS = [
    { icon: "🛏️", name: "Bedroom show", fans: 0, mul: 1, crowd: 3 },
    { icon: "🎂", name: "Birthday party", fans: 30, mul: 1.6, crowd: 8 },
    { icon: "🏫", name: "School assembly", fans: 90, mul: 2.4, crowd: 11 },
    { icon: "📺", name: "Local TV", fans: 220, mul: 3.6, crowd: 11 },
    { icon: "🎪", name: "Science fair", fans: 500, mul: 5.5, crowd: 11 },
    { icon: "🎓", name: "University", fans: 1000, mul: 8, crowd: 11 },
  ];

  // ---------- recipes ----------
  // Every step is something you actually do at the table. The wrong jar is a real mistake.
  const S = {
    scoop: (item, icon, n, decoys) => ({ do: "scoop", item, icon, n, decoys }),
    drops: (item, icon, n, decoys) => ({ do: "drops", item, icon, n, decoys }),
    pour: (item, icon, to, color, decoys, opt) => Object.assign({ do: "pour", item, icon, to, color, decoys }, opt || {}),
    stir: (tool, laps) => ({ do: "stir", tool, laps }),
    rub: (icon, n) => ({ do: "rub", icon, n }),
    tap: (item, icon, n) => ({ do: "tap", item, icon, n }),
    pick: (item, icon, decoys) => ({ do: "pick", item, icon, decoys }),
  };

  const EXPS = [
    {
      id: "volcano", icon: "🌋", name: "Volcano", pay: 3, lab: 0,
      recipe: [
        S.scoop("baking soda", "🥄", 2, [["🥣", "flour"], ["🧂", "salt"]]),
        S.pour("vinegar", "🧴", 0.55, "#e9dc9e", [["💧", "water"], ["🧃", "juice"]]),
        S.drops("dish soap", "🧼", 3, [["🎨", "food dye"], ["🍋", "lemon"]]),
        S.stir("🥄", 2),
      ],
      fact: "Baking soda is a base and vinegar is an acid. Together they make carbon dioxide — those bubbles are a gas you just made.",
    },
    {
      id: "slime", icon: "🫧", name: "Slime", pay: 4, lab: 0,
      recipe: [
        S.pour("glue", "🧴", 0.5, "#f4f2ea", [["💧", "water"], ["🥛", "milk"]]),
        S.scoop("baking soda", "🥄", 1, [["🧂", "salt"], ["🍬", "sugar"]]),
        S.pour("contact lens solution", "💧", 0.3, "#dfeaf5", [["🫒", "oil"], ["🧴", "vinegar"]]),
        S.stir("🥄", 3),
      ],
      fact: "The solution has borax in it. Borax links the long molecules in glue together, so the chains stretch and slide but can't pull apart — that's slime.",
    },
    {
      id: "balloon", icon: "🎈", name: "Static balloon", pay: 4, lab: 0,
      recipe: [
        S.rub("🎈", 8),
        S.pick("paper", "📄", [["🔩", "a nail"], ["🥄", "a spoon"]]),
      ],
      fact: "Rubbing the balloon on a jumper scrapes electrons off the wool onto the balloon. Opposites attract, so it tugs the little paper bits.",
    },
    {
      id: "egg", icon: "🥚", name: "Floating egg", pay: 4, lab: 1,
      recipe: [
        S.pour("water", "💧", 0.5, "#9fd0ef", [["🧃", "juice"], ["🥛", "milk"]]),
        S.scoop("salt", "🧂", 4, [["🍬", "sugar"], ["🥣", "flour"]]),
        S.stir("🥄", 3),
        S.pick("egg", "🥚", [["🥔", "a potato"], ["🍋", "a lemon"]]),
      ],
      fact: "Salt water is denser than the egg. Add enough salt and the egg can't push it out of the way, so it floats instead of sinking.",
    },
    {
      id: "oobleck", icon: "🫠", name: "Oobleck", pay: 5, lab: 1,
      recipe: [
        S.scoop("cornstarch", "🥣", 4, [["🧂", "salt"], ["🍬", "sugar"]]),
        S.pour("water", "💧", 0.4, "#bfe3ff", [["🧴", "vinegar"], ["🫒", "oil"]]),
        S.stir("🥄", 2),
        S.tap("punch it", "👊", 3),
      ],
      fact: "Cornstarch and water is a non-Newtonian fluid: hit it fast and it acts like a solid, ease in slowly and your finger sinks.",
    },
    {
      id: "rainbow", icon: "🌈", name: "Density rainbow", pay: 6, lab: 2,
      recipe: [
        S.pour("honey", "🍯", 0.2, "#c98a2b", [["💧", "water"], ["🫒", "oil"]],
          { label: "the densest goes first", ask: "The densest liquid goes in first. Which one is it?" }),
        S.pour("dish soap", "🧴", 0.2, "#4bb3a0", [["🧃", "juice"], ["🥛", "milk"]],
          { label: "next densest", ask: "Next densest — what goes on top of the honey?" }),
        S.pour("water", "💧", 0.2, "#5aa9e6", [["🧴", "vinegar"], ["🍯", "honey"]],
          { label: "then water", ask: "Now the water." }),
        S.pour("oil", "🫒", 0.2, "#d9c86a", [["🥛", "milk"], ["🧴", "glue"]],
          { label: "lightest last", ask: "The lightest one floats on top. Pour it last." }),
      ],
      fact: "Honey is the densest, then dish soap, then water, then oil. Pour the dense one first and it stays at the bottom instead of mixing.",
    },
    {
      id: "ink", icon: "🕳️", name: "Invisible ink", pay: 6, lab: 2,
      recipe: [
        S.pour("lemon juice", "🍋", 0.3, "#f0efd6", [["💧", "water"], ["🥛", "milk"]]),
        S.stir("🖌️", 1),
        S.pour("candle", "🕯️", 0.7, "#b5793a", [["💧", "water"], ["🧊", "ice"]],
          { label: "heat it, don't burn it", ask: "Hold the candle under the paper — let go before it scorches.", noFill: true }),
      ],
      fact: "Lemon juice is almost colourless until it's heated. The heat breaks it down and it browns — that's the message appearing.",
    },
    {
      id: "rocket", icon: "🚀", name: "Bottle rocket", pay: 7, lab: 3,
      recipe: [
        S.pour("water", "💧", 0.3, "#9fd0ef", [["🧃", "juice"], ["🥛", "milk"]]),
        S.pick("cork", "🍾", [["⚽", "a ball"], ["🥤", "a cup"]]),
        S.tap("pump the air", "💨", 6),
      ],
      fact: "The air blasts out of the bottom of the bottle. Push one way and you're pushed the other — that's Newton's third law.",
    },
    {
      id: "mentos", icon: "🥤", name: "Mentos geyser", pay: 8, lab: 3,
      recipe: [
        S.pour("soda", "🥤", 0.6, "#4a2f22", [["💧", "water"], ["🧃", "juice"]]),
        S.drops("mints", "🍬", 4, [["🧊", "ice"], ["🍋", "lemon"]]),
        S.tap("step back", "🏃", 2),
      ],
      fact: "The mint is covered in tiny bumps. Every bump is a place for gas to form a bubble, all at the same moment — so the bottle erupts.",
    },
    {
      id: "toothpaste", icon: "🐘", name: "Elephant toothpaste", pay: 9, lab: 4,
      recipe: [
        S.pour("hydrogen peroxide", "🧴", 0.5, "#cfe9f7", [["💧", "water"], ["🧴", "vinegar"]]),
        S.drops("dish soap", "🧼", 3, [["🎨", "food dye"], ["🍋", "lemon"]]),
        S.scoop("yeast", "🥄", 1, [["🧂", "salt"], ["🍬", "sugar"]]),
        S.stir("🥄", 1),
      ],
      fact: "Yeast breaks hydrogen peroxide down very fast. The oxygen it gives off gets trapped by the soap, and the foam climbs out of the bottle.",
    },
    {
      id: "magnet", icon: "🧲", name: "Electromagnet", pay: 8, lab: 5,
      recipe: [
        S.stir("🧵", 4),
        S.pick("battery", "🔋", [["🧊", "ice"], ["🥤", "a cup"]]),
        S.pick("paperclip", "📎", [["🥫", "a tin can"], ["🥤", "a plastic cup"]]),
      ],
      fact: "A current in a coil makes a magnetic field. Wrap the coil round a nail and you get a magnet you can switch off — and only iron things jump to it.",
    },
  ];
  const expById = (id) => EXPS.find((e) => e.id === id);

  // ---------- saved game ----------
  function freshState() {
    return { v: 2, coins: 6, supplies: 3, fans: 0, lab: 0, house: 0, facts: [], shows: 0, won: false };
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* no saving */ } }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); return d && d.v === 2 ? d : null; } catch (e) { return null; }
  }

  let s = null;
  const bestTier = () => { let t = TIERS[0]; for (const x of TIERS) if (s.fans >= x.fans) t = x; return t; };
  const tierIndex = () => TIERS.indexOf(bestTier());
  const unlocked = () => EXPS.filter((e) => e.lab <= s.lab);
  const hasFact = (id) => s.facts.includes(id);

  function msg(text) {
    const box = $("msg");
    box.textContent = text;
    box.classList.add("on");
    clearTimeout(msg._t);
    msg._t = setTimeout(() => box.classList.remove("on"), 3200);
  }

  // ---------- room ----------
  function renderAll() { renderHud(); renderGoal(); renderRoom(); renderActs(); }

  function renderHud() {
    $("coins").textContent = money(s.coins);
    $("fans").textContent = money(s.fans);
    $("labName").textContent = LABS[s.lab].icon + " " + LABS[s.lab].name;
    $("houseName").textContent = HOUSES[s.house].icon + " " + HOUSES[s.house].name;
  }

  function renderGoal() {
    const bits = [];
    bits.push(s.house >= 2 ? "🏡 big house ✅" : "🏡 buy a big house");
    bits.push(tierIndex() >= 5 ? "🎓 show at the university ✅" : "🎓 do a show at the university");
    $("goal").innerHTML = "Goal: " + bits.join(" · ") + " → 🥼 become a scientist";
  }

  function renderRoom() {
    const lab = LABS[s.lab];
    const room = $("room");
    room.style.background = lab.bg;
    const shelf = unlocked().map((e) => `<span title="${e.name}">${e.icon}</span>`).join("");
    const tier = bestTier();
    room.innerHTML = `
      <div class="wall"></div>
      <div class="floor"></div>
      <div class="rug"></div>
      <div class="poster">⚗️</div>
      <div class="window">${s.house >= 2 ? "🏞️" : "🌙"}</div>
      <div class="house-badge" title="${HOUSES[s.house].name}">${HOUSES[s.house].icon}</div>
      <div class="kid">🧑‍🔬</div>
      <div class="bench"><div class="shelf">${shelf}</div></div>
      <div class="crowd-tag">${tier.icon} ${tier.name} · ⭐ ${money(s.fans)}</div>`;
  }

  function renderActs() {
    const canShow = s.supplies >= 3;
    $("acts").innerHTML = `
      <button class="big-btn" id="showBtn" type="button" ${canShow ? "" : "disabled"}>
        🎪 Do a show ${canShow ? "" : "— need 3 ⚗️ supplies"}
      </button>
      <div class="two">
        <button class="big-btn quiet" id="shopBtn" type="button">🛒 Shop</button>
        <button class="big-btn quiet" id="factBtn" type="button">📓 Notebook ${s.facts.length}/${EXPS.length}</button>
      </div>`;
    $("showBtn").onclick = openPick;
    $("shopBtn").onclick = openShop;
    $("factBtn").onclick = openFacts;
  }

  // ---------- picking experiments ----------
  let picked = [];
  function openPick() {
    if (s.supplies < 3) { msg("A show needs 3 ⚗️ supplies. Grab some in the shop."); return openShop(); }
    picked = [];
    $("pickNote").textContent = `${bestTier().icon} ${bestTier().name} — pick 3 experiments. Each one uses 1 ⚗️ supply.`;
    const grid = $("expGrid");
    grid.innerHTML = "";
    for (const e of unlocked()) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exp-card";
      b.dataset.id = e.id;
      b.innerHTML = `<span class="ico">${e.icon}</span><b>${e.name}</b><small>💰 ${e.pay} a show</small>`;
      b.onclick = () => {
        const i = picked.indexOf(e.id);
        if (i >= 0) picked.splice(i, 1);
        else if (picked.length < 3) picked.push(e.id);
        else { msg("Only 3 experiments in a show!"); return; }
        paintPick();
      };
      grid.appendChild(b);
    }
    paintPick();
    $("pickScreen").hidden = false;
  }

  function paintPick() {
    [...$("expGrid").children].forEach((b) => b.classList.toggle("on", picked.includes(b.dataset.id)));
    $("startShowBtn").disabled = picked.length !== 3;
    $("pickMsg").textContent = picked.length === 3 ? "Ready — the crowd is waiting!" : `Pick ${3 - picked.length} more.`;
  }

  // ---------- the show ----------
  let show = null;

  function beginShow() {
    if (picked.length !== 3) return;
    s.supplies -= 3;
    save();
    show = {
      list: picked.map(expById), i: 0, coins: 0, fans: 0,
      counts: [0, 0, 0], newFacts: [], tier: bestTier(), startTier: tierIndex(),
    };
    $("pickScreen").hidden = true;
    $("playScreen").hidden = false;
    nextExperiment();
  }

  function nextExperiment() {
    if (show.i >= show.list.length) return finishShow();
    const exp = show.list[show.i];
    $("playTitle").textContent = `${exp.icon} ${exp.name}`;
    $("playCount").textContent = `${show.i + 1} / ${show.list.length}`;
    $("grade").textContent = "";
    renderCrowd(-1);
    const host = $("stage");
    host.innerHTML = "";
    runRecipe(exp, host, (q) => finishExperiment(exp, clamp(q, 0, 1)));
  }

  function renderCrowd(grade) {
    const n = Math.min(show.tier.crowd, 12);
    const face = grade < 0 ? "😐" : grade === 2 ? "🤩" : grade === 1 ? "😀" : "😂";
    $("crowd").textContent = face.repeat(n);
  }

  function finishExperiment(exp, q) {
    const grade = q >= 0.8 ? 2 : q >= 0.45 ? 1 : 0;
    const mult = grade === 2 ? 1.15 : grade === 1 ? 0.7 : 0.25;
    const pay = Math.max(1, Math.round(exp.pay * show.tier.mul * mult));
    const fanMul = Math.max(1, Math.round(show.tier.mul));
    const fanGain = (grade === 2 ? 3 : grade === 1 ? 2 : 0) * fanMul;

    show.coins += pay;
    show.fans += fanGain;
    show.counts[grade] += 1;
    if (grade >= 1 && !hasFact(exp.id)) show.newFacts.push(exp.id);

    const words = grade === 2 ? "🤩 PERFECT!" : grade === 1 ? "😀 That worked!" : "😂 It flopped…";
    $("grade").textContent = `${words}  +💰${pay}${fanGain ? "  +⭐" + fanGain : ""}`;
    renderCrowd(grade);
    setTimeout(() => { show.i += 1; nextExperiment(); }, 1300);
  }

  function finishShow() {
    s.coins += show.coins;
    s.fans += show.fans;
    s.shows += 1;
    for (const id of show.newFacts) if (!hasFact(id)) s.facts.push(id);
    save();

    const perfect = show.counts[2] === 3;
    const tierUp = tierIndex() > show.startTier;

    $("playScreen").hidden = true;
    $("resArt").textContent = perfect ? "🤩🎉" : "🎪";
    $("resTitle").textContent = perfect ? "Perfect show!" : "Show's over!";
    $("resText").innerHTML = `You performed at the ${show.tier.icon} <b>${show.tier.name}</b>.`;

    const rows = $("resRows");
    rows.innerHTML = `
      <div class="row"><span class="ico">💰</span><span class="txt"><b>+${money(show.coins)} coins</b>from the audience</span></div>
      <div class="row"><span class="ico">⭐</span><span class="txt"><b>+${money(show.fans)} fans</b>${tierUp ? "You've got a bigger audience now!" : "Keep going for a bigger audience."}</span></div>`;
    for (const id of show.newFacts) {
      const e = expById(id);
      const div = el("div", "row");
      div.innerHTML = `<span class="ico">${e.icon}</span><span class="txt"><b>📓 written down</b>${e.fact}</span>`;
      rows.appendChild(div);
    }

    const won = tierIndex() >= 5 && s.house >= 2 && !s.won;
    if (won) { s.won = true; save(); }
    $("resBtn").onclick = () => {
      $("resultScreen").hidden = true;
      renderAll();
      if (won) {
        $("endText").innerHTML = `You did your show at the 🎓 <b>university</b> from your own 🏡 <b>${HOUSES[s.house].name}</b>, and the professors gave you a 🥼 lab coat. Your notebook has <b>${s.facts.length} of ${EXPS.length}</b> experiments in it. You're a scientist!`;
        $("endScreen").hidden = false;
      }
    };
    $("resultScreen").hidden = false;
  }

  // ---------- reading a recipe ----------
  function stepChip(st) {
    if (st.label) return st.label;
    switch (st.do) {
      case "scoop": return `${st.n} × ${st.icon} ${st.item}`;
      case "drops": return `${st.n} drops ${st.icon}`;
      case "pour": return `pour ${st.icon} ${st.item}`;
      case "stir": return `stir ${st.tool || "🥄"} ×${st.laps}`;
      case "rub": return `rub ${st.icon} ×${st.n}`;
      case "tap": return `${st.icon} ${st.item} ×${st.n}`;
      case "pick": return `add ${st.icon} ${st.item}`;
      default: return "?";
    }
  }

  function renderChips(host, steps, now) {
    host.innerHTML = steps.map((st, k) =>
      `<span class="st${k < now ? " done" : k === now ? " now" : ""}">${k + 1}. ${stepChip(st)}</span>`).join("");
  }

  // ---------- doing the experiment ----------
  function runRecipe(exp, host, done) {
    const steps = exp.recipe;
    const qs = [];
    const st = { liq: 0, color: "#5aa9e6", pow: 0 };
    let i = 0, busy = false, cleanup = null;
    const recipeEl = $("recipe");

    host.innerHTML = `
      <div class="jars" id="jars"></div>
      <div class="tool" id="tool" hidden></div>
      <div class="bowl" id="bowl"><i class="liq"></i><i class="pow"></i><i class="foam"></i></div>
      <div class="gauge off" id="gauge"><i class="lvl"></i><i class="tgt"></i></div>
      <div class="count" id="countTxt"></div>
      <div class="hint" id="hint"></div>
      <button class="stage-btn" id="doneBtn" type="button" hidden>Done ✅</button>`;

    const jarsEl = host.querySelector("#jars");
    const bowl = host.querySelector("#bowl");
    const liqEl = bowl.querySelector(".liq");
    const powEl = bowl.querySelector(".pow");
    const foamEl = bowl.querySelector(".foam");
    const gauge = host.querySelector("#gauge");
    const lvlEl = gauge.querySelector(".lvl");
    const tgtEl = gauge.querySelector(".tgt");
    const toolEl = host.querySelector("#tool");
    const hint = host.querySelector("#hint");
    const countTxt = host.querySelector("#countTxt");
    const doneBtn = host.querySelector("#doneBtn");

    function paintBowl() {
      liqEl.style.height = Math.min(86, st.liq * 88) + "%";
      liqEl.style.background = st.color;
      powEl.style.height = Math.min(42, st.pow * 11) + "%";
    }
    function gaugeOff() { gauge.classList.add("off"); lvlEl.style.height = "0%"; }
    function reset() {
      if (cleanup) { cleanup(); cleanup = null; }
      jarsEl.innerHTML = "";
      toolEl.hidden = true;
      toolEl.textContent = "";
      doneBtn.hidden = true;
      doneBtn.disabled = true;
      doneBtn.onclick = null;
      gaugeOff();
      countTxt.textContent = "";
      bowl.classList.remove("stirring");
      bowl.style.cursor = "";
      hint.textContent = "";
    }
    function jarButton(it, onClick) {
      const b = el("button", "jar");
      b.type = "button";
      b.innerHTML = `<span class="ic">${it.icon}</span><span class="nm">${it.name}</span>`;
      b.onclick = onClick;
      jarsEl.appendChild(b);
      return b;
    }
    function choices(st2) {
      return shuffle([{ icon: st2.icon, name: st2.item, ok: true }]
        .concat((st2.decoys || []).map(([icon, name]) => ({ icon, name, ok: false }))));
    }
    function flash(b) {
      b.classList.add("bad");
      setTimeout(() => b.classList.remove("bad"), 360);
    }
    function finishStep(q) {
      if (busy) return;
      busy = true;
      qs.push(clamp(q, 0, 1));
      if (cleanup) { cleanup(); cleanup = null; }
      setTimeout(() => { busy = false; i += 1; startStep(); }, 430);
    }

    // --- step types -------------------------------------------------
    function stepTap(kind) {
      return (st2) => {
        let n = 0, bad = 0;
        const verb = kind === "scoop" ? "scoop" : kind === "drops" ? "drop" : "tap";
        hint.textContent = `${kind === "scoop" ? "Add" : kind === "drops" ? "Add" : "Do it"}: ${st2.n} × ${st2.icon} ${st2.item}. One ${verb} at a time.`;
        for (const it of choices(st2)) {
          jarButton(it, (ev) => {
            const b = ev.currentTarget;
            if (!it.ok) { bad += 1; flash(b); hint.textContent = `That's ${it.name} — not ${st2.item}.`; return; }
            if (n >= st2.n + 2) return;
            n += 1;
            if (kind === "scoop") st.pow += 1;
            else st.liq = Math.min(0.9, st.liq + 0.01);
            paintBowl();
            countTxt.textContent = `${n} / ${st2.n}`;
            hint.textContent = n < st2.n ? `${st2.n - n} to go.` : n === st2.n ? "That looks right — hit Done." : "Careful, that's more than the recipe!";
          });
        }
        doneBtn.hidden = false;
        doneBtn.disabled = false;
        doneBtn.onclick = () => finishStep(1 - Math.abs(n - st2.n) * 0.34 - bad * 0.2);
      };
    }

    function stepPour(st2) {
      gauge.classList.remove("off");
      const lo = Math.max(0.05, st2.to - 0.05);
      const hi = Math.min(1, st2.to + 0.05);
      tgtEl.style.bottom = lo * 100 + "%";
      tgtEl.style.height = (hi - lo) * 100 + "%";
      lvlEl.style.background = st2.color || "#5aa9e6";
      hint.textContent = st2.ask || `Pour the ${st2.item} — hold the jar, let go inside the green band.`;

      let level = 0, holding = false, last = 0, raf = 0, over = false, bad = 0, t0 = 0;
      const RATE = 0.4; // full jug in 2.5s

      for (const it of choices(st2)) {
        const b = jarButton(it, () => {});
        b.onclick = null;
        if (it.ok) {
          b.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            if (over || holding) return;
            holding = true;
            t0 = performance.now();
          });
        } else {
          b.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            bad += 1;
            flash(b);
            hint.textContent = `That's ${it.name} — not ${st2.item}.`;
          });
        }
      }

      function elapsed() {
        return holding ? Math.min(1, ((performance.now() - t0) / 1000) * RATE) : level;
      }

      function up() {
        if (!holding || over) return;
        level = elapsed();   // read the clock before dropping the flag
        holding = false;
        stop();
      }
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);

      function frame() {
        if (holding && !over) {
          level = elapsed();
          lvlEl.style.height = level * 100 + "%";
          countTxt.textContent = Math.round(level * 100) + "%";
          if (level >= 1) stop();
        }
        raf = requestAnimationFrame(frame);
      }

      function stop() {
        if (over) return;
        over = true;
        cancelAnimationFrame(raf);
        holding = false;
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        let q;
        if (level >= lo && level <= hi) q = 1;
        else if (level > hi) q = clamp(1 - (level - hi) * 8, 0, 1);
        else q = clamp(1 - (lo - level) * 6, 0, 1);
        q = clamp(q - bad * 0.25, 0, 1);
        if (!st2.noFill) {
          st.liq = Math.min(0.9, st.liq + Math.max(level, 0.06) * 0.55);
          st.color = st2.color || st.color;
        }
        paintBowl();
        hint.textContent = level > hi ? "Over the line — too much!" : level < lo ? "Nowhere near enough." : "Just right!";
        setTimeout(() => finishStep(q), 480);
      }

      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      };
    }

    function stepSwirl(st2, mode) {
      const need = mode === "rub" ? st2.n : st2.laps;
      const unit = mode === "rub" ? "rubs" : "laps";
      const max = need * 1.35;
      const lo = need * 0.9, hi = need * 1.02;
      let amount = 0, ended = false, last = 0, raf = 0;

      gauge.classList.remove("off");
      lvlEl.style.background = "#2fa39a";
      tgtEl.style.bottom = (lo / max) * 100 + "%";
      tgtEl.style.height = ((hi - lo) / max) * 100 + "%";
      toolEl.textContent = st2.tool || st2.icon || "🥄";
      toolEl.hidden = false;
      hint.textContent = mode === "rub"
        ? `Rub the ${st2.icon} back and forth on your jumper. Stop in the green band.`
        : `Stir with the ${st2.tool} — drag round and round in the bowl, stop in the band.`;

      let dragging = false, lastX = 0, lastY = 0, dir = 0;
      const surf = mode === "rub" ? host : bowl;

      surf.addEventListener("pointerdown", (e) => {
        dragging = true;
        lastX = e.clientX; lastY = e.clientY;
        if (mode === "stir") bowl.classList.add("stirring");
        try { surf.setPointerCapture(e.pointerId); } catch (err) { /* older browser */ }
      });
      const stopDrag = () => { dragging = false; bowl.classList.remove("stirring"); };
      surf.addEventListener("pointerup", stopDrag);
      surf.addEventListener("pointercancel", stopDrag);

      surf.addEventListener("pointermove", (e) => {
        if (!dragging || ended) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        if (mode === "stir") {
          amount = Math.min(max, amount + Math.hypot(dx, dy) / 210);
        } else {
          if (Math.abs(dx) > 7) {
            const nd = Math.sign(dx);
            if (dir !== 0 && nd !== dir) amount = Math.min(max, amount + 1);
            dir = nd;
          }
        }
        lvlEl.style.height = (amount / max) * 100 + "%";
        countTxt.textContent = `${amount.toFixed(1)} / ${need} ${unit}`;
        if (amount >= max) stop();
      });

      function frame(t) {
        if (!last) last = t;
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (!ended && mode === "rub") {
          amount = Math.max(0, amount - dt * 0.55);
          lvlEl.style.height = (amount / max) * 100 + "%";
          countTxt.textContent = `${amount.toFixed(1)} / ${need} ${unit}`;
        }
        raf = requestAnimationFrame(frame);
      }

      function stop() {
        if (ended) return;
        ended = true;
        cancelAnimationFrame(raf);
        stopDrag();
        let q;
        if (amount >= lo && amount <= hi) q = 1;
        else if (amount > hi) q = clamp(1 - (amount - hi) / (need * 0.5), 0, 1);
        else q = clamp((amount / lo) * 0.8, 0, 0.8);
        hint.textContent = amount > hi ? "Overdid it — it's a mess." : amount < lo ? "Haven't done it enough." : "Just right!";
        setTimeout(() => finishStep(q), 480);
      }

      doneBtn.hidden = false;
      doneBtn.disabled = false;
      doneBtn.onclick = () => stop();
      raf = requestAnimationFrame(frame);
      cleanup = () => { cancelAnimationFrame(raf); stopDrag(); };
    }

    function stepPick(st2) {
      hint.textContent = `Pick the ${st2.item}.`;
      for (const it of choices(st2)) {
        jarButton(it, (ev) => {
          const b = ev.currentTarget;
          if (it.ok) {
            b.classList.add("good");
            hint.textContent = `Yes — ${st2.item}.`;
            setTimeout(() => finishStep(1), 420);
          } else {
            flash(b);
            b.disabled = true;
            hint.textContent = `${it.name} won't do it. It has to be ${st2.item}.`;
            setTimeout(() => finishStep(0.12), 900);
          }
        });
      }
    }

    function startStep() {
      reset();
      if (i >= steps.length) return finale();
      const st2 = steps[i];
      renderChips(recipeEl, steps, i);
      if (st2.do === "pour") return stepPour(st2);
      if (st2.do === "stir") return stepSwirl(st2, "stir");
      if (st2.do === "rub") return stepSwirl(st2, "rub");
      if (st2.do === "pick") return stepPick(st2);
      return stepTap(st2.do)(st2);
    }

    function pop(x, y, txt) {
      const p = el("div", "pop", txt || "✨");
      p.style.left = x + "%";
      p.style.top = y + "%";
      host.appendChild(p);
    }

    function finale() {
      renderChips(recipeEl, steps, steps.length);
      const avg = qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : 0;
      const big = avg >= 0.8;
      hint.textContent = big ? "💥 WHOOMPH — it's everywhere!" : avg >= 0.45 ? "…it fizzes over a bit." : "…nothing much happens.";
      foamEl.style.height = (big ? 96 : 45 + avg * 45) + "%";
      bowl.classList.add("stirring");
      const bits = big ? ["💥", "🫧", "✨", exp.icon] : ["🫧", exp.icon];
      for (let k = 0; k < (big ? 10 : 5); k += 1) {
        setTimeout(() => pop(rand(16, 84), rand(26, 58), bits[k % bits.length]), k * 120);
      }
      setTimeout(() => done(clamp(avg, 0, 1)), 1600);
    }

    paintBowl();
    startStep();
  }

  // ---------- shop ----------
  function addRow(icon, title, text, btnText, can, onclick) {
    const row = el("div", "row");
    row.innerHTML = `<span class="ico">${icon}</span><span class="txt"><b>${title}</b>${text}</span>`;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = btnText;
    b.disabled = !can;
    b.onclick = onclick;
    row.appendChild(b);
    $("shopRows").appendChild(row);
  }

  function openShop() {
    const rows = $("shopRows");
    rows.innerHTML = "";

    addRow("⚗️", "Supplies", `${s.supplies} in the box · a show uses 3`,
      "Buy 1 — 💰1", s.coins >= 1, () => { s.coins -= 1; s.supplies += 1; afterBuy(); });

    const nextLab = LABS[s.lab + 1];
    if (nextLab) {
      const newOnes = EXPS.filter((e) => e.lab === s.lab + 1).map((e) => e.icon).join(" ");
      addRow(nextLab.icon, `Better lab: ${nextLab.name}`, `Unlocks ${newOnes || "more space"}`,
        `💰 ${nextLab.cost}`, s.coins >= nextLab.cost, () => {
          s.coins -= nextLab.cost; s.lab += 1; afterBuy();
          msg(`New lab: ${LABS[s.lab].name}! ${newOnes} unlocked.`);
        });
    } else {
      addRow("🔬", "Lab", "This is the best lab there is", "Done ✅", false, () => {});
    }

    const nextHouse = HOUSES[s.house + 1];
    if (nextHouse) {
      addRow(nextHouse.icon, `New home: ${nextHouse.name}`, s.house + 1 >= 2 ? "A real scientist's house" : "Room to spread out",
        `💰 ${nextHouse.cost}`, s.coins >= nextHouse.cost, () => {
          s.coins -= nextHouse.cost; s.house += 1; afterBuy();
          msg(`You moved into a ${HOUSES[s.house].name}! ${HOUSES[s.house].icon}`);
        });
    } else {
      addRow("🏰", "Home", "You already live in the mansion", "Done ✅", false, () => {});
    }

    $("shopNote").textContent = `You have 💰${money(s.coins)} and ⚗️${s.supplies} supplies.`;
    $("shopScreen").hidden = false;
  }

  function afterBuy() { save(); renderAll(); openShop(); }

  // ---------- notebook ----------
  function openFacts() {
    const rows = $("factRows");
    rows.innerHTML = "";
    for (const e of EXPS) {
      const known = hasFact(e.id);
      const row = el("div", "row" + (known ? "" : " locked"));
      row.innerHTML = `<span class="ico">${known ? e.icon : "❔"}</span><span class="txt"><b>${known ? e.name : "Not tried yet"}</b>${known ? e.fact : e.lab > s.lab ? "Unlock it with a better lab." : "Do this experiment in a show to write it down."}</span>`;
      rows.appendChild(row);
    }
    $("factScreen").hidden = false;
  }

  // ---------- start ----------
  function startGame() {
    $("startScreen").hidden = true;
    renderAll();
    msg(`Welcome to your ${LABS[s.lab].name}. Do a show to earn your first coins!`);
  }

  function init() {
    const saved = load();
    // Draw the lab behind the start screen, so it doesn't look empty before you press a button
    s = saved || freshState();
    $("continueBtn").hidden = !saved;
    $("continueBtn").onclick = () => { if (saved) { s = saved; startGame(); } };
    $("newBtn").onclick = () => { s = freshState(); save(); startGame(); };

    $("startShowBtn").onclick = beginShow;
    $("pickBackBtn").onclick = () => { $("pickScreen").hidden = true; };
    $("shopClose").onclick = () => { $("shopScreen").hidden = true; renderAll(); };
    $("factClose").onclick = () => { $("factScreen").hidden = true; };
    $("endBtn").onclick = () => { $("endScreen").hidden = true; renderAll(); };

    renderAll();
  }

  init();
})();
