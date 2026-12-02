// Escape! An escape room story in an old mansion.
// Level 1 (exciting) has 2 rooms, Level 2 (creepy) has 3 rooms. Escape Level 1 in under 1 hour to unlock Level 2.
// The puzzles make you THINK: counting, a little math, reading clocks, reading backwards, secret codes,
// Roman numerals, putting clues in order... and watch out for the Trickster's fake clues!
// Every round the puzzles are the same, but the answers are different.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "amygames.escape.save";
  const UNLOCK_SECS = 60 * 60; // escape Level 1 in under 1 hour to unlock Level 2
  const FREE_HINTS = 3;        // everyone starts with 3 free hints
  const HINT_COST = 20;        // after that, a hint costs 20 coins
  const LEVEL_COINS = 10;      // you get 10 coins every time you finish a level
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const CIRCLED = ["①", "②", "③", "④", "⑤"];
  const CLOCKS = ["🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚", "🕛"]; // 1 o'clock ... 12 o'clock
  const ROMAN = ["I", "II", "III"];

  // ---------- Items you can carry ----------
  // (items with "read" are notes or maps: click them in your bag to read them)
  const ITEMS = {
    key: { icon: "🗝️", name: "small key" },
    flashlight: { icon: "🔦", name: "flashlight" },
    candle: { icon: "🕯️", name: "candle" },
    map: { icon: "🗺️", name: "treasure map", read: () => ["🗺️", "The treasure map", `An old explorer's map. You see:<br><span class="clue" style="letter-spacing:2px">${run().ans.mapIcons.join(" ")}</span>`] },
    magnifier: { icon: "🔍", name: "magnifying glass" },
    bookNote: { icon: "📜", name: "desk note", read: () => ["📜", "A note from the desk", `<i>"The secret book: count the <b>red</b> books on the shelf, then add the number on the knight's shield."</i>`] },
    goldKey: { icon: "🔑", name: "golden key" },
    heartKey: { icon: "💗", name: "heart key" },
    screwdriver: { icon: "🪛", name: "screwdriver" },
    battery: { icon: "🔋", name: "battery" },
    fuse: { icon: "🔌", name: "fuse" },
    gear: { icon: "⚙️", name: "gear" },
  };
  const COLORS = { red: "🟥", blue: "🟦", green: "🟩", yellow: "🟨" };
  const NOTES = ["Do", "Re", "Mi", "Fa", "Sol"];
  const NOTE_ICONS = { Do: "🔴", Re: "🟠", Mi: "🟡", Fa: "🟢", Sol: "🔵" };
  const SYMBOLS = ["🌙", "⭐", "☀️", "⚡"];
  const LAB_ICONS = ["🧪", "⚗️", "🧫", "🧲"];

  // New answers for every round (same puzzles, different answers!)
  function newAnswers(level) {
    if (level === 1) {
      // Bedroom code: ① = stars on the map, ② = stars − trees, ③ = the hour on the clock, ④ = ② + ③
      const stars = rint(4, 9), trees = rint(1, stars - 1);
      const d1 = stars, d2 = stars - trees, d3 = rint(1, Math.max(1, 9 - d2)), d4 = d2 + d3;
      const mapIcons = shuffle([...Array(stars).fill("⭐"), ...Array(trees).fill("🌲"), ...Array(rint(2, 4)).fill("🏔️"), "❌"]);
      // Library: the globe shows the colors BACKWARDS; book = red books + Roman number on the shield
      const colors = shuffle(Object.keys(COLORS));
      const shield = rint(1, 3), red = rint(1, 5);
      const shelf = shuffle([...Array(red).fill("📕"), ...Array(rint(2, 4)).fill("📗"), ...Array(rint(2, 4)).fill("📘"), ...Array(rint(1, 3)).fill("📙")]);
      return { code: [d1, d2, d3, d4], mapIcons, colors, shield, shelf, book: red + shield };
    }
    // Ballroom: notes are mixed up with order numbers; the heart door wants TWICE the dead roses
    const notes = shuffle(NOTES);
    const dead = rint(3, 8);
    const vase = shuffle([...Array(dead).fill("🥀"), ...Array(rint(2, 5)).fill("🌹"), ...Array(rint(2, 4)).fill("🌷")]);
    // Lab: a secret code: each icon means a number. The toolbox code is 3 icons.
    const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
    const labKey = LAB_ICONS.map((icon, i) => ({ icon, n: values[i] }));
    const toolOrder = shuffle(labKey).slice(0, 3);
    const password = pick(["MOON", "STAR", "FROG", "CAKE", "BEAR", "SNOW", "LAMP", "DRUM", "WOLF", "RAIN"]);
    // Attic: 4 symbols (2 behind the bats, 2 in the lightning); the clock = a clock time + some hours
    const symbols = shuffle(SYMBOLS);
    const start = rint(1, 12), add = rint(2, 4);
    const hour = ((start - 1 + add) % 12) + 1;
    const fakeHour = hour === 12 ? 6 : 12;
    return { notes, noteShow: shuffle(notes.map((x, i) => ({ x, i }))), dead, vase, labKey, toolOrder, password, symbols, start, add, hour, fakeHour };
  }

  // ---------- Saved game ----------
  let s = null;
  function fresh() { return { v: 2, unlocked: 1, best: {}, run: null, coins: 0, hints: FREE_HINTS, sound: true }; }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* no saving */ } }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!d) return null;
      if (d.v === 1) { d.v = 2; d.run = null; d.sound = true; } // (the puzzles changed, so start the round fresh)
      return d.v === 2 ? d : null;
    } catch (e) { return null; }
  }
  // the round you're playing now: { level, room, ans, inv, flags, secs }
  const run = () => s.run;
  const has = (id) => run().inv.includes(id);
  const flag = (k) => !!run().flags[k];
  const setFlag = (k) => { run().flags[k] = 1; save(); };
  let held = null; // the item you're holding

  // ---------- Spooky sounds (made by the computer, no files needed) ----------
  let audio = null;
  function sound(kind) {
    if (!s || !s.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime;
      const gain = audio.createGain();
      gain.connect(audio.destination);
      if (kind === "boom" || kind === "bang") {
        const o = audio.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(kind === "boom" ? 90 : 140, t);
        o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
        gain.gain.setValueAtTime(0.14, t); // (quieter boom)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
        o.connect(gain); o.start(t); o.stop(t + 0.75);
      } else if (kind === "creak") {
        const o = audio.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(180, t);
        o.frequency.linearRampToValueAtTime(260, t + 0.5);
        o.frequency.linearRampToValueAtTime(150, t + 1);
        gain.gain.setValueAtTime(0.02, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 1);
        o.connect(gain); o.start(t); o.stop(t + 1);
      } else if (kind === "whisper") {
        const len = audio.sampleRate * 1.2;
        const buf = audio.createBuffer(1, len, audio.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
        const src = audio.createBufferSource();
        src.buffer = buf;
        const f = audio.createBiquadFilter();
        f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 2;
        gain.gain.value = 0.07;
        src.connect(f); f.connect(gain); src.start(t);
      } else if (kind === "ding" || kind === "wrong") {
        const o = audio.createOscillator();
        o.type = kind === "ding" ? "triangle" : "square";
        o.frequency.setValueAtTime(kind === "ding" ? 880 : 150, t);
        if (kind === "ding") o.frequency.setValueAtTime(1320, t + 0.12);
        gain.gain.setValueAtTime(kind === "ding" ? 0.1 : 0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(gain); o.start(t); o.stop(t + 0.4);
      } else if (kind === "note") {
        // (used by the piano)
      }
    } catch (e) { /* no sound */ }
  }
  function playNote(name) {
    if (!s.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const freq = { Do: 262, Re: 294, Mi: 330, Fa: 349, Sol: 392 }[name];
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = "triangle"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.65);
    } catch (e) { /* no sound */ }
  }
  function renderSound() { $("soundBtn").textContent = s.sound ? "🔊" : "🔇"; }
  $("soundBtn").addEventListener("click", () => { s.sound = !s.sound; save(); renderSound(); if (s.sound) sound("ding"); });

  // ---------- Showing things ----------
  function say(t) { $("msg").textContent = t; }
  function give(id) {
    if (!has(id)) run().inv.push(id);
    sound("ding");
    save(); renderInv();
  }
  function takeAway(id) {
    run().inv = run().inv.filter((x) => x !== id);
    if (held === id) held = null;
    save(); renderInv();
  }
  function renderInv() {
    const box = $("inv");
    box.innerHTML = '<span class="label">🎒 Bag:</span>';
    if (!run() || !run().inv.length) { box.insertAdjacentHTML("beforeend", '<span class="none">Nothing yet. Look around!</span>'); return; }
    for (const id of run().inv) {
      const it = ITEMS[id];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item" + (held === id ? " held" : "");
      b.title = it.name;
      b.textContent = it.icon;
      b.addEventListener("click", () => {
        if (paused()) return;
        if (it.read) { const [art, title, text] = it.read(); look(art, title, text); return; } // read notes and maps
        held = held === id ? null : id;
        say(held ? `✋ You're holding the ${it.icon} ${it.name}. Click something in the room to use it!` : "You put it back in your bag.");
        renderInv();
      });
      box.appendChild(b);
    }
  }
  function shakeObj(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

  // A pop-up to look at something closely (and puzzles)
  function look(art, title, text, body) {
    $("lookArt").textContent = art;
    $("lookTitle").textContent = title;
    $("lookText").innerHTML = text;
    $("lookBody").innerHTML = "";
    $("lookNote").textContent = "";
    if (body) body($("lookBody"));
    $("lookScreen").hidden = false;
  }
  const lookNote = (t) => { $("lookNote").textContent = t; };
  const closeLook = () => { $("lookScreen").hidden = true; };
  $("lookClose").addEventListener("click", closeLook);
  const wrong = (t) => { lookNote(t); sound("wrong"); };

  // A typed code lock
  function codeLock(box, length, check, placeholder) {
    const inp = document.createElement("input");
    inp.className = "code-input";
    inp.maxLength = length;
    inp.placeholder = placeholder || "?".repeat(length);
    inp.inputMode = /^[\d?]+$/.test(placeholder || "0") ? "numeric" : "text";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "big-btn";
    b.textContent = "Try it 🔓";
    const go = () => check(inp.value.trim().toUpperCase());
    b.addEventListener("click", go);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    box.appendChild(inp);
    box.appendChild(b);
    setTimeout(() => inp.focus(), 50);
  }
  // A lock where you press buttons in the right order
  function buttonLock(box, buttons, length, check, onPress) {
    let entered = [];
    const show = document.createElement("div");
    show.className = "entered";
    const pad = document.createElement("div");
    pad.className = "puzzle";
    const draw = () => { show.textContent = entered.map((k) => buttons.find((x) => x.id === k).icon).join(" ") || "…"; };
    for (const btn of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = btn.icon + (btn.small ? `<br><small style="font-size:11px">${btn.small}</small>` : "");
      b.addEventListener("click", () => {
        if (onPress) onPress(btn.id);
        entered.push(btn.id);
        draw();
        if (entered.length === length) {
          const ok = check(entered);
          if (!ok) setTimeout(() => { entered = []; draw(); }, 700);
        }
      });
      pad.appendChild(b);
    }
    draw();
    box.appendChild(show);
    box.appendChild(pad);
  }

  // ---------- The rooms ----------
  // Each thing: where it is (x, y in %), how big, and what happens when you click it.
  const ROOMS = [
    // ===== Level 1, Room 1: exciting =====
    {
      name: "The Explorer's Bedroom", mood: "exciting", style: "exciting",
      intro: { art: "🚪💥🧭", title: "Level 1: CRASH!", text: "The big front door slams shut behind you and Lily! You're locked in an old explorer's bedroom. The door out has a lock with <b>4 numbers</b>. The explorer hid the code in pieces all over the room: ① ② ③ ④. Find them all, and figure them out!" },
      things: [
        { id: "rug", icon: "🟫", label: "Rug", x: 22, y: 86, size: 46, click() {
          if (flag("rug")) return say("Just a dusty old rug.");
          setFlag("rug"); give("key");
          say("You lift the dusty rug... *cough cough*... and find a 🗝️ small key!");
        } },
        { id: "wardrobe", icon: "🚪", label: "Wardrobe", x: 12, y: 46, size: 70, click(el) {
          if (flag("wardrobe")) return say("Just old explorer coats and a pith helmet. 🎩");
          if (held !== "key") { shakeObj(el); return say("The wardrobe is locked. There's a tiny keyhole..."); }
          setFlag("wardrobe"); takeAway("key"); give("flashlight"); give("map");
          look("🚪🗺️", "It opens!", "The wardrobe swings open... A <b>🗺️ treasure map</b> flutters out, and on the floor there's a <b>🔦 flashlight</b>!<br><small>(Click the map in your bag to read it.)</small>");
        } },
        { id: "painting", icon: "🖼️", label: "Painting", x: 40, y: 26, size: 54, click() {
          if (held === "flashlight" || flag("painting")) {
            setFlag("painting");
            return look("🖼️🔦", "The explorer's painting", `Hidden writing glows in the flashlight:<br><span class="clue">① = how many ⭐ are on my treasure map</span>`);
          }
          say("A painting of a brave old explorer. 🧭 There's something written on it, but it's too dark to see.");
        } },
        { id: "window", icon: "🪟", label: "Window", x: 82, y: 28, size: 58, click() {
          if (held === "candle" || flag("window")) {
            setFlag("window");
            return look("🪟🕯️", "The foggy window", `The candle warms the foggy glass... finger writing appears!<br><span class="clue">② = ⭐ take away 🌲</span><br>(the stars and trees on the map)`);
          }
          say("The window is cold and foggy. Maybe something warm would help...");
        } },
        { id: "clock", icon: CLOCKS[0], label: "Ship's clock", x: 60, y: 24, size: 46, click() {
          setFlag("clock");
          look(CLOCKS[run().ans.code[2] - 1], "The ship's clock", "The old ship's clock stopped. Look at the short hand! What time is it?");
        } },
        { id: "bed", icon: "🛏️", label: "Bed", x: 38, y: 68, size: 72, click() {
          if (held === "flashlight" || flag("bedNote")) {
            setFlag("bedNote");
            return look("🛏️🔦", "Under the bed", `You shine the flashlight under the bed. A note is stuck there:<br><span class="clue">③ = the hour the ship's clock stopped</span>`);
          }
          if (!flag("cat")) { setFlag("cat"); sound("bang"); return look("🛏️🐈", "Under the bed...", "WHOOSH! A cat jumps out from under the bed and zooms away! 🐈💨 It's too dark to see what else is under there."); }
          say("It's too dark under the bed to see anything...");
        } },
        { id: "pillow", icon: "💤", label: "Pillow", x: 30, y: 60, size: 30, click() {
          setFlag("pillow");
          look("💤📜", "A note in the pillow", `<span class="clue">④ = ② + ③</span>`);
        } },
        { id: "desk", icon: "📝", label: "Note on desk", x: 52, y: 64, size: 34, click() {
          setFlag("fake");
          look("📝😇", "A note", `<i>"Psst! The code is <b>1 2 3 4</b>. Trust me!<br>— your friend 😇"</i><br><br><small>Hmm... who wrote this? Is it really a friend?</small>`);
        } },
        { id: "table", icon: "🕯️", label: "Candle", x: 66, y: 62, size: 40, hide: () => has("candle") || flag("window"), click() {
          give("candle"); say("You take the 🕯️ candle. It's still warm. Someone was here just before you!");
          render();
        } },
        { id: "door", icon: "🚪", label: "Door (🔢 lock)", x: 90, y: 58, size: 78, click() {
          look("🚪🔢", "The locked door", "The door has a lock with 4 numbers: ① ② ③ ④", (box) => {
            codeLock(box, 4, (v) => {
              if (v === run().ans.code.join("")) { closeLook(); sound("ding"); nextRoom(); }
              else if (v === "1234") wrong("😈 HA HA HA! The note was a TRICK! Find the real clues!");
              else wrong("🔒 Bzzzt! Wrong code. Check every clue again!");
            }, "0000");
          });
        } },
      ],
      hint() {
        if (!has("key") && !flag("wardrobe")) return "Look on the floor. Things can hide UNDER other things. 👀";
        if (!flag("wardrobe")) return "Hold the 🗝️ key (click it in your bag), then click something tall with a keyhole.";
        if (!flag("painting")) return "Hold the 🔦 flashlight and click the painting on the wall.";
        if (!flag("bedNote")) return "The flashlight can also help you see somewhere dark... like under something.";
        if (!has("candle") && !flag("window")) return "Something warm is on the little table... take it!";
        if (!flag("window")) return "Hold the 🕯️ candle and click something cold and foggy.";
        if (!flag("pillow")) return "You have ①, ② and ③... where's ④? Check something soft on the bed.";
        return "Read the 🗺️ map in your bag and count carefully! ① = stars. ② = stars minus trees. ③ = the clock's hour. ④ = ② plus ③. And don't trust the note on the desk!";
      },
    },
    // ===== Level 1, Room 2: exciting =====
    {
      name: "The Secret Library", mood: "exciting", style: "exciting",
      intro: { art: "📚✨", title: "The Secret Library", text: "You and Lily run into a huge library with books all the way up to the ceiling! The fireplace crackles, a knight's armor stands guard... The big door has a <b>golden lock</b>. Somewhere in here is a golden key." },
      things: [
        { id: "globe", icon: "🌍", label: "Globe", x: 44, y: 60, size: 50, click() {
          setFlag("globe");
          const back = [...run().ans.colors].reverse();
          look("🌍📜", "The spinning globe", `You spin the globe... it stops and pops open! Inside is a note written in mirror writing:<br><span class="clue">${back.map((c) => COLORS[c]).join(" ")}</span><br><i>"!sdrawkcab em daeR"</i>`);
        } },
        { id: "desk", icon: "🗄️", label: "Desk (🎨 lock)", x: 64, y: 66, size: 62, click() {
          if (flag("desk")) return say("The desk drawer is open and empty.");
          look("🗄️🎨", "The desk", "The drawer has a lock with 4 colored buttons. Press them in the right order!", (box) => {
            buttonLock(box, Object.entries(COLORS).map(([id, icon]) => ({ id, icon })), 4, (entered) => {
              if (entered.join() === run().ans.colors.join()) {
                setFlag("desk"); give("magnifier"); give("bookNote"); closeLook();
                look("🗄️🔍", "Pop!", "The drawer springs open! Inside: a <b>🔍 magnifying glass</b> and a <b>📜 note</b>.<br><small>(Click the note in your bag to read it.)</small>");
                return true;
              }
              if (entered.join() === [...run().ans.colors].reverse().join()) wrong("🔒 Clunk. Hmm... did you read the note the right way?");
              else wrong("🔒 Clunk. Wrong colors! Try again.");
              return false;
            });
          });
        } },
        { id: "shelf", icon: "📚", label: "Bookshelf", x: 18, y: 40, size: 84, click() {
          if (flag("book")) return say("The secret drawer in the bookshelf is empty now.");
          setFlag("shelf");
          look("📚", "The bookshelf", `The top shelf has these books:<br><span class="clue" style="letter-spacing:1px">${run().ans.shelf.join("")}</span><br>Below them are 9 old books with numbers. Which one do you pull?`, (box) => {
            const pad = document.createElement("div");
            pad.className = "puzzle";
            for (let n = 1; n <= 9; n++) {
              const b = document.createElement("button");
              b.type = "button";
              b.textContent = n;
              b.addEventListener("click", () => {
                if (n === run().ans.book) {
                  setFlag("book"); give("goldKey"); closeLook(); sound("boom");
                  look("📚🔑", "RUMBLE... CLICK!", "You pull the book... the whole bookshelf rumbles and a secret drawer slides out! Inside: a <b>🔑 golden key</b>!");
                } else if (n === 9) wrong("😈 HA HA! That's the Trickster's book! A spring pops out and boings you on the nose! 🤡");
                else wrong(pick(["📕 Just a book about frogs 🐸. Nope!", "📗 A cookbook. Yum, but no.", "📘 A boring book about rocks.", "📙 A joke book. Ha ha! But nothing happens."]));
              });
              pad.appendChild(b);
            }
            box.appendChild(pad);
          });
        } },
        { id: "armor", icon: "🛡️", label: "Knight's shield", x: 30, y: 62, size: 50, click() {
          if (held === "magnifier" || flag("shield")) {
            setFlag("shield");
            return look("🛡️🔍", "The knight's shield", `With the magnifying glass you see old letters carved on the shield:<br><span class="clue">${ROMAN[run().ans.shield - 1]}</span><br><small>The knights of long ago wrote numbers in a funny way...</small>`);
          }
          sound("bang");
          say("CLANK! The knight's arm moves!!! ...Oh, Lily bumped it. 😅 There's something tiny carved on the shield.");
        } },
        { id: "fire", icon: "🔥", label: "Fireplace", x: 84, y: 64, size: 58, click() {
          if (held === "magnifier" || flag("ashes")) {
            setFlag("ashes");
            return look("🔥🔍", "The fireplace", `In the ashes there's a burnt note:<br><span class="clue">"Pull book 9! 😈"</span><br><small>It's signed... <b>the Trickster</b>.</small>`);
          }
          say("The fire crackles. There's something tiny in the ashes.");
        } },
        { id: "telescope", icon: "🔭", label: "Telescope", x: 46, y: 26, size: 44, click() { sound("whisper"); say("You look through the telescope... the moon! And WHOOSH, a bat flies right past! 🦇"); } },
        { id: "door", icon: "🚪", label: "Door (🔑 lock)", x: 92, y: 36, size: 74, click(el) {
          if (held !== "goldKey") { shakeObj(el); return say("A big door with a golden keyhole. It needs a golden key!"); }
          takeAway("goldKey"); sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("globe")) return "Something round on the floor can spin... 🌍";
        if (!flag("desk")) return "The globe's note says \"Read me backwards!\" So press the colors in the OPPOSITE order: last one first!";
        if (!flag("shield")) return "Read the 📜 note from the desk. Then hold the 🔍 magnifying glass and look at the knight's shield.";
        if (!flag("shelf")) return "Count the RED books 📕 on the bookshelf's top shelf.";
        if (!flag("book")) return "Book number = red books + the shield's Roman number (I = 1, II = 2, III = 3). Don't trust the Trickster!";
        return "Hold the 🔑 golden key and click the door!";
      },
    },
    // ===== Level 2, Room 3: creepy =====
    {
      name: "The Haunted Ballroom", mood: "creepy", style: "creepy",
      intro: { art: "👻💃🥀", title: "Level 2: The Haunted Ballroom", text: "Behind the library door is a dark, dusty ballroom. Spooky music is playing... but nobody is there. They say the ghosts of a prince and princess still dance here every night. The door out is shaped like a heart, with a number lock." },
      things: [
        { id: "letter", icon: "💌", label: "Old letter", x: 30, y: 70, size: 42, click() {
          setFlag("letter");
          look("💌👻", "An old letter", "The paper is cold as ice...<br><i>\"Our song is in the music box, but the ghosts mixed up the notes. Play them on the piano <b>in the right order</b>, and my heart key is yours.<br>The heart door wants the <b>dead roses</b>... but the mirror knows the secret.<br>— the Ghost Prince\"</i> 👻");
        } },
        { id: "musicbox", icon: "🎶", label: "Music box", x: 52, y: 60, size: 44, click() {
          setFlag("music");
          const show = run().ans.noteShow;
          look("🎶👻", "The music box", `A tiny dancer spins all by itself... The notes are all mixed up! Each one has a little number:<br><span class="clue" style="letter-spacing:1px">${show.map((n) => `${CIRCLED[n.i]}${NOTE_ICONS[n.x]}${n.x}`).join("  ")}</span>`);
        } },
        { id: "piano", icon: "🎹", label: "Piano", x: 18, y: 46, size: 76, click() {
          if (flag("piano")) return say("You play a little song on the piano. 🎵 The ghosts sway...");
          look("🎹", "The piano", "Play the ghost song! Press 5 keys.", (box) => {
            buttonLock(box, NOTES.map((x) => ({ id: x, icon: NOTE_ICONS[x], small: x })), 5, (entered) => {
              if (entered.join() === run().ans.notes.join()) {
                setFlag("piano"); give("heartKey"); closeLook(); sound("whisper");
                look("🎹👻", "The ghosts are dancing!", "Two ghosts float out of the floor and dance around you! 👻👻 The piano lid lifts by itself... and inside is a <b>💗 heart key</b>!");
                return true;
              }
              wrong("🎵 A cold wind blows... wrong song! Try again.");
              return false;
            }, playNote);
          });
        } },
        { id: "vase", icon: "🥀", label: "Vase of flowers", x: 74, y: 60, size: 48, click() {
          setFlag("roses");
          look("🏺", "A vase of old flowers", `Flowers from the last dance. Some are still alive... some are dead.<br><span class="clue" style="letter-spacing:1px">${run().ans.vase.join("")}</span>`);
        } },
        { id: "mirror", icon: "🪞", label: "Mirror", x: 48, y: 26, size: 52, click() {
          setFlag("mirror"); sound("whisper");
          look("🪞👻", "The mirror", `In the mirror you see two ghosts dancing behind you... You turn around. NOBODY is there!!! 😱<br>Then letters appear in the foggy mirror:<br><span class="clue">ECIWT</span>`);
        } },
        { id: "chandelier", icon: "💎", label: "Chandelier", x: 70, y: 14, size: 40, click() { sound("creak"); say("The dusty chandelier starts swinging... all by itself. Creeeak... creeeak... 😨"); } },
        { id: "door", icon: "🚪", label: "Heart door", x: 91, y: 48, size: 76, click(el) {
          if (held !== "heartKey" && !flag("heartIn")) { shakeObj(el); return say("The door has a heart-shaped keyhole, and under it a number lock."); }
          if (held === "heartKey") { setFlag("heartIn"); takeAway("heartKey"); }
          look("🚪💗", "The heart door", "The heart key fits! Now the number lock waits...", (box) => {
            codeLock(box, 2, (v) => {
              if (v === String(run().ans.dead * 2)) { closeLook(); sound("creak"); nextRoom(); }
              else if (v === String(run().ans.dead)) wrong("💔 Close... a ghost whispers: \"Ask the mirror...\"");
              else wrong("💔 A ghostly voice whispers: \"Nooo...\"");
            }, "??");
          });
        } },
      ],
      hint() {
        if (!flag("letter")) return "Read the old letter on the floor. 💌";
        if (!flag("music")) return "The letter says the song is in the music box. 🎶";
        if (!flag("piano")) return "Play the notes on the piano in the order of their little numbers: ① first, then ②, ③, ④, ⑤!";
        if (!flag("roses")) return "Look at the vase. Count only the DEAD roses 🥀 (not the red roses or the tulips).";
        if (!flag("mirror")) return "The letter says the mirror knows the secret... 🪞";
        return "The mirror word ECIWT is backwards: TWICE! So the door number is the dead roses TWO times (dead roses + dead roses).";
      },
    },
    // ===== Level 2, Room 4: creepy =====
    {
      name: "The Mad Scientist's Lab", mood: "creepy", style: "lab",
      intro: { art: "🧟🧪⚡", title: "The Mad Scientist's Lab", text: "The heart door opens into a dark, secret laboratory. Green potions bubble, wires spark, and a giant robot sits in the corner with its eyes closed... A computer screen is black. The lab door won't open." },
      things: [
        { id: "poster", icon: "📋", label: "Poster", x: 50, y: 22, size: 44, click() {
          setFlag("poster");
          look("📋🧪", "The scientist's poster", `A poster of the scientist's secret code:<br><span class="clue" style="letter-spacing:1px">${run().ans.labKey.map((k) => `${k.icon} = ${k.n}`).join("   ")}</span>`);
        } },
        { id: "toolbox", icon: "🧰", label: "Toolbox (🔢 lock)", x: 16, y: 72, size: 50, click() {
          if (flag("toolbox")) return say("Just some old nails and bolts in the toolbox.");
          look("🧰", "The toolbox", `It has a lock with 3 numbers. Scratched on the lid:<br><span class="clue">${run().ans.toolOrder.map((k) => k.icon).join(" ")}</span>`, (box) => {
            codeLock(box, 3, (v) => {
              if (v === run().ans.toolOrder.map((k) => k.n).join("")) { setFlag("toolbox"); give("screwdriver"); closeLook(); say("Click! The toolbox opens. Inside: a 🪛 screwdriver!"); }
              else wrong("🔒 Nope. Maybe the poster can help you crack the code...");
            }, "000");
          });
        } },
        { id: "power", icon: "⚡", label: "Power box", x: 34, y: 34, size: 48, click(el) {
          if (flag("power")) return say("The power box is open. Bzzzt!");
          if (held !== "screwdriver") { shakeObj(el); return say("A power box with a metal cover. It's screwed shut tight."); }
          setFlag("power"); takeAway("screwdriver"); give("battery"); sound("bang");
          say("Twist, twist, twist... the cover comes off! Inside is a 🔋 battery. ZAP! Your hair stands up! ⚡");
        } },
        { id: "robot", icon: "🤖", label: "Robot", x: 64, y: 54, size: 78, click(el) {
          if (flag("robot")) return look("🤖", "The robot", `"MY... WORDS... COME... OUT... BACKWARDS... <span class="clue">${run().ans.password.split("").reverse().join("")}</span>"`);
          if (held !== "battery") { shakeObj(el); return say("A creepy old robot with its eyes closed. Is it watching you? 😨 It has an empty battery slot. 🔋?"); }
          setFlag("robot"); takeAway("battery"); give("fuse"); sound("boom");
          look("🤖⚡", "IT'S ALIVE!", `The robot's eyes flash red! It turns its head toward you and creaks: "MY... WORDS... COME... OUT... BACKWARDS... THE PASSWORD IS... <span class="clue">${run().ans.password.split("").reverse().join("")}</span>"<br>Then a <b>🔌 fuse</b> pops out of its chest!`);
        } },
        { id: "potions", icon: "🧪", label: "Potions", x: 84, y: 62, size: 46, click() { sound("whisper"); say(pick(["A green potion bubbles... and something inside BLINKS at you! 👁️😱", "Fizz! A potion makes a spooky green cloud! 💨", "This jar has something wiggly inside... EWWW! 🐛"])); } },
        { id: "computer", icon: "💻", label: "Computer", x: 30, y: 62, size: 52, click(el) {
          if (flag("labOpen")) return say("The screen says: DOOR OPEN. 😊");
          if (!flag("fuseIn")) {
            if (held !== "fuse") { shakeObj(el); return say("The computer screen is black. There's an empty fuse slot. No power!"); }
            setFlag("fuseIn"); takeAway("fuse"); sound("ding");
            say("You push the 🔌 fuse in. BZZZT! The computer turns on!");
          }
          look("💻", "The computer", "ENTER PASSWORD:", (box) => {
            codeLock(box, 8, (v) => {
              if (v === run().ans.password) { setFlag("labOpen"); closeLook(); sound("ding"); say("✅ ACCESS GRANTED! WHIRRR... CLICK! The lab door unlocks!"); }
              else if (v === run().ans.password.split("").reverse().join("")) wrong("❌ WRONG. Hmm... the robot said its words come out BACKWARDS...");
              else wrong("❌ WRONG PASSWORD.");
            }, "PASSWORD");
          });
        } },
        { id: "door", icon: "🚪", label: "Lab door", x: 92, y: 40, size: 74, click(el) {
          if (!flag("labOpen")) { shakeObj(el); return say("The lab door is locked by the computer."); }
          sound("creak"); nextRoom();
        } },
      ],
      hint() {
        if (!flag("toolbox")) return flag("poster") ? "Each picture on the toolbox lid is a number. Use the poster to swap each picture for its number!" : "There's a poster on the wall with the scientist's secret code. 📋";
        if (!flag("power")) return "Hold the 🪛 screwdriver and click something that's screwed shut.";
        if (!flag("robot")) return "The robot needs a 🔋 battery! Hold it and click the robot.";
        if (!flag("fuseIn")) return "The computer has no power. Hold the 🔌 fuse and click the computer.";
        if (!flag("labOpen")) return "The robot's words come out BACKWARDS. Turn its word around (last letter first) and type that!";
        return "The door is open. Go through it!";
      },
    },
    // ===== Level 2, Room 5: creepy finale =====
    {
      name: "The Clock Tower Attic", mood: "creepy", style: "attic",
      intro: { art: "🦇🕰️⚡", title: "The Clock Tower Attic", text: "You climb up dusty stairs into the attic of the clock tower. Thunder rumbles, bats hang from the ceiling, and a giant clock ticks... but one of its gears is missing. This is the last room. GET OUT!" },
      things: [
        { id: "doll", icon: "🪆", label: "Old doll", x: 22, y: 64, size: 46, click() {
          setFlag("doll"); sound("whisper");
          const a = run().ans;
          look("🪆😨", "The old doll", `The doll's head slowly turns... toward YOU! 😱 In its tiny hand is a note:<br><span class="clue">"The bats sleep ${a.add} hours after ${CLOCKS[a.start - 1]}"</span>`);
        } },
        { id: "scratch", icon: "📝", label: "Scratched note", x: 36, y: 82, size: 32, click() {
          setFlag("scratch");
          look("📝😈", "A scratched note", `<span class="clue">"SET THE CLOCK TO ${run().ans.fakeHour}!!!"</span><br><small>The handwriting looks... tricky. 😈</small>`);
        } },
        { id: "bats", icon: "🦇", label: "Bats", x: 48, y: 16, size: 44, click() {
          setFlag("bats"); sound("whisper");
          const sy = run().ans.symbols;
          look("🦇🦇🦇", "SCREEEECH!", `The bats fly all around you!!! When they're gone, you see symbols painted on the wall:<br><span class="clue">① ${sy[0]}   ② ${sy[1]}</span>`);
        } },
        { id: "window", icon: "🪟", label: "Window", x: 82, y: 40, size: 52, click() {
          setFlag("lightning"); sound("boom");
          const sy = run().ans.symbols;
          look("🪟⚡", "CRACK!", `Lightning flashes! For one second, you see symbols glowing on the roof outside:<br><span class="clue">③ ${sy[2]}   ④ ${sy[3]}</span>`);
        } },
        { id: "chest", icon: "🗃️", label: "Chest (🔣 lock)", x: 66, y: 72, size: 54, click() {
          if (flag("chest")) return say("The chest is open and empty. A spider 🕷️ lives in it now.");
          look("🗃️🕸️", "A cobwebby chest", "The lock has 4 symbol buttons. Press them in the right order!", (box) => {
            buttonLock(box, SYMBOLS.map((x) => ({ id: x, icon: x })), 4, (entered) => {
              if (entered.join() === run().ans.symbols.join()) {
                setFlag("chest"); give("gear"); closeLook(); sound("creak");
                look("🗃️⚙️", "Creak!", "The chest opens! Cobwebs everywhere... and inside is a big <b>⚙️ gear</b>!");
                return true;
              }
              wrong("🔒 Nope! The lock won't open.");
              return false;
            });
          });
        } },
        { id: "spider", icon: "🕷️", label: "Spider", x: 86, y: 20, size: 34, click() { sound("bang"); say("A big hairy spider drops down in front of your face! AAAH! 🕷️😱"); } },
        { id: "clock", icon: "🕰️", label: "Giant clock", x: 46, y: 54, size: 90, click(el) {
          if (!flag("gearIn")) {
            if (held !== "gear") { shakeObj(el); return say("The giant clock is broken. A big gear is missing! ⚙️"); }
            setFlag("gearIn"); takeAway("gear"); sound("bang");
            say("You put the ⚙️ gear in. CLUNK! The clock starts ticking again! Now set the right time...");
          }
          let h = 12;
          look("🕰️", "The giant clock", "Turn the clock to the right hour!", (box) => {
            const show = document.createElement("div");
            show.className = "entered";
            const draw = () => { show.textContent = `${CLOCKS[h - 1]} ${h} o'clock`; };
            const pad = document.createElement("div");
            pad.className = "puzzle";
            const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "◀";
            const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "▶";
            minus.addEventListener("click", () => { h = h === 1 ? 12 : h - 1; draw(); });
            plus.addEventListener("click", () => { h = h === 12 ? 1 : h + 1; draw(); });
            pad.appendChild(minus); pad.appendChild(plus);
            const set = document.createElement("button");
            set.type = "button"; set.className = "big-btn"; set.textContent = "Set the time ⏰";
            set.addEventListener("click", () => {
              if (h === run().ans.hour) { closeLook(); sound("boom"); nextRoom(); }
              else if (h === run().ans.fakeHour) wrong("😈 HA HA HA! The scratched note was a TRICK!");
              else wrong("Tick tock... nothing happens. Wrong time!");
            });
            draw();
            box.appendChild(show); box.appendChild(pad); box.appendChild(set);
          });
        } },
      ],
      hint() {
        if (!flag("bats")) return "Something is hanging from the ceiling... scare them away! 🦇";
        if (!flag("lightning")) return "You found symbols ① and ②. Where are ③ and ④? Look outside... ⚡";
        if (!flag("chest")) return "Press the 4 symbols on the chest in order: ① ② (behind the bats), then ③ ④ (from the lightning).";
        if (!flag("gearIn")) return "Hold the ⚙️ gear and click the giant clock.";
        if (!flag("doll")) return "The creepy doll is holding something... 🪆";
        return "Read the clock picture on the doll's note (look at the short hand), then count forward that many hours. After 12 comes 1! And don't trust the scratched note.";
      },
    },
  ];
  const LEVELS = { 1: [0, 1], 2: [2, 3, 4] };
  const roomNow = () => ROOMS[LEVELS[run().level][run().room]];

  // ---------- Drawing the room ----------
  function render() {
    const r = roomNow();
    $("levelLabel").textContent = `Level ${run().level} · Room ${run().room + 1} of ${LEVELS[run().level].length}`;
    $("roomTitle").innerHTML = `${r.name} <small>${{ creepy: "👻 creepy", exciting: "⚡ exciting" }[r.mood]}</small>`;
    const sc = $("scene");
    sc.className = "scene " + r.style;
    sc.innerHTML = '<div class="floor"></div>';
    for (const t of r.things) {
      if (t.hide && t.hide()) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "obj";
      b.style.left = `${t.x}%`;
      b.style.top = `${t.y}%`;
      b.style.fontSize = `clamp(${Math.round(t.size * 0.55)}px, ${(t.size / 9).toFixed(1)}vw, ${t.size}px)`;
      b.innerHTML = `${t.icon}<small>${t.label}</small>`;
      b.addEventListener("click", () => {
        if (paused()) return;
        t.click(b);
        renderInv();
      });
      sc.appendChild(b);
    }
    sc.insertAdjacentHTML("beforeend", '<div class="vignette"></div>');
    renderInv();
    renderTime();
  }
  function renderTime() {
    const m = Math.floor((run() ? run().secs : 0) / 60);
    $("timeLabel").textContent = `⏱️ ${m} min`;
  }
  const paused = () => ["startScreen", "lookScreen", "storyScreen"].some((id) => !$(id).hidden);

  // ---------- Surprise events: scary in Level 2, exciting in Level 1 ----------
  let scareIn = 25;
  function scare() {
    const sc = $("scene");
    const creepy = roomNow().mood === "creepy";
    const add = (html, cls, ms) => {
      const d = document.createElement("div");
      d.className = cls;
      d.innerHTML = html;
      sc.appendChild(d);
      setTimeout(() => d.remove(), ms);
    };
    const shake = () => { sc.classList.remove("shake-screen"); void sc.offsetWidth; sc.classList.add("shake-screen"); };
    if (creepy) {
      const kind = pick(["flicker", "ghost", "whisper", "bang", "eyes"]);
      if (kind === "flicker") { sc.classList.add("flicker"); setTimeout(() => sc.classList.remove("flicker"), 1600); sound("creak"); say("The lights flicker... on... off... on... 😨"); }
      if (kind === "ghost") { add("👻", "fly-ghost", 4700); sound("whisper"); say("Did you see that?! Something white just floated across the room! 👻"); }
      if (kind === "whisper") { add("GET OUT...", "scare-text", 3100); sound("whisper"); say("A cold voice whispers... \"get ouuut...\" 😱"); }
      if (kind === "bang") { shake(); sound("bang"); say("BANG! A door slammed somewhere in the mansion! 💥"); }
      if (kind === "eyes") { add("👀", "dark-eyes", 2600); sound("whisper"); say("Two eyes are watching you from the dark corner... then they're gone. 👀"); }
    } else {
      const kind = pick(["rumble", "bat", "thud"]);
      if (kind === "rumble") { shake(); sound("boom"); say("RUMBLE! The whole floor shakes! Is the mansion moving?! 😮"); }
      if (kind === "bat") { add("🦇", "fly-ghost", 4700); sound("whisper"); say("WHOOSH! A bat swoops through the room! 🦇"); }
      if (kind === "thud") { shake(); sound("bang"); say("THUD! Something heavy fell in the next room! What was that?!"); }
    }
  }

  // Story cards
  let storyNext = null, storyNext2 = null;
  function story(art, title, text, btn, next, btn2, next2) {
    $("storyArt").textContent = art;
    $("storyTitle").textContent = title;
    $("storyText").innerHTML = text;
    $("storyBtn").textContent = btn || "Continue";
    storyNext = next || null;
    $("storyBtn2").hidden = !btn2;
    $("storyBtn2").textContent = btn2 || "";
    storyNext2 = next2 || null;
    $("storyScreen").hidden = false;
  }
  $("storyBtn").addEventListener("click", () => { $("storyScreen").hidden = true; const n = storyNext; storyNext = null; if (n) n(); });
  $("storyBtn2").addEventListener("click", () => { $("storyScreen").hidden = true; const n = storyNext2; storyNext2 = null; if (n) n(); });

  // ---------- Playing ----------
  function startLevel(level) {
    s.run = { level, room: 0, ans: newAnswers(level), inv: [], flags: {}, secs: 0 };
    held = null;
    lastHint = "";
    scareIn = 20 + Math.random() * 15;
    save();
    $("startScreen").hidden = true;
    render();
    const r = roomNow();
    say("Click things to look at them. Find the clues... and THINK! 🧠");
    sound("boom");
    story(r.intro.art, r.intro.title, r.intro.text, "Let's escape! 🔐");
  }
  function nextRoom() {
    held = null;
    lastHint = "";
    run().room++;
    run().inv = [];
    if (run().room >= LEVELS[run().level].length) { finishLevel(); return; }
    save();
    render();
    const r = roomNow();
    say("A new room! Look around for clues. 🔍");
    story(r.intro.art, r.intro.title, r.intro.text, "Let's go! 🔐");
  }
  const timeText = (secs) => {
    const m = Math.floor(secs / 60), sec = secs % 60;
    return m ? `${m} minute${m === 1 ? "" : "s"} and ${sec} second${sec === 1 ? "" : "s"}` : `${sec} seconds`;
  };
  function finishLevel() {
    const r = run();
    const level = r.level, secs = r.secs;
    if (!s.best[level] || secs < s.best[level]) s.best[level] = secs;
    s.coins += LEVEL_COINS; // 10 coins for finishing a level!
    s.run = null;
    renderMoney();
    const coinsText = `<br><br>💰 You earned <b>${LEVEL_COINS} coins</b>! You have ${s.coins} now. (A hint costs ${HINT_COST}.)`;
    save();
    if (level === 1) {
      if (secs < UNLOCK_SECS) {
        s.unlocked = 2; save();
        story("🎉🔓", "You escaped Level 1!", `You and Lily escaped in <b>${timeText(secs)}</b>! That's under 1 hour, so <b>Level 2 is unlocked!</b> 👻🧟🦇<br><br>But wait... the next door leads deeper into the mansion... where things get CREEPY...${coinsText}`,
          "Play Level 2 ▶", () => startLevel(2), "Back to levels", showMenu);
      } else {
        story("😅⏱️", "You escaped... but slowly!", `You escaped in <b>${timeText(secs)}</b>. To unlock Level 2 you need to escape in <b>under 1 hour</b>.<br><br>Try again! The puzzles are the same, but <b>the answers will be different</b> this time.${coinsText}`,
          "Try again 🔁", () => startLevel(1), "Back to levels", showMenu);
      }
    } else {
      story("🌅🏆🎉", "YOU ESCAPED THE MANSION!", `The clock goes BONG... BONG... BONG... and the clock face swings open: a ladder to the roof! You and Lily climb out just as the sun comes up. You're FREE! 🌅<br><br>Level 2 time: <b>${timeText(secs)}</b>${coinsText}`,
        "Play again (new answers) 🔁", () => startLevel(2), "Back to levels", showMenu);
    }
  }

  // Hints: you start with 3 free ones. After that, a hint costs 20 coins.
  // (If you ask again before doing anything new, you see the same hint for free.)
  let lastHint = "";
  function renderMoney() {
    $("coinLabel").textContent = `💰 ${s.coins}`;
    $("hintBtn").textContent = s.hints > 0 ? `💡 Hint (${s.hints} free)` : `💡 Hint (💰${HINT_COST})`;
  }
  $("hintBtn").addEventListener("click", () => {
    if (!run() || paused()) return;
    const h = roomNow().hint();
    if (h === lastHint) { say("💡 " + h); return; }
    if (s.hints > 0) {
      s.hints--;
      lastHint = h;
      save(); renderMoney();
      say(`💡 ${h} (${s.hints} free hint${s.hints === 1 ? "" : "s"} left)`);
      return;
    }
    if (s.coins < HINT_COST) {
      say(`💡 You're out of free hints. A hint costs 💰${HINT_COST}, and you have 💰${s.coins}. Finish a level to earn 💰${LEVEL_COINS}! Think hard, you can do it! 🧠💪`);
      return;
    }
    look("💡💰", "Buy a hint?", `A hint costs <b>💰${HINT_COST}</b>. You have <b>💰${s.coins}</b>.`, (box) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "big-btn"; b.textContent = `Yes, buy a hint (💰${HINT_COST})`;
      b.addEventListener("click", () => {
        s.coins -= HINT_COST;
        lastHint = h;
        save(); renderMoney(); closeLook();
        say("💡 " + h);
      });
      box.appendChild(b);
    });
  });

  // ---------- Notes: a piece of paper to write your clues on ----------
  $("notesBtn").addEventListener("click", () => {
    if (!run() || paused()) return;
    look("📝", "My notes", "Write down your clues so you don't forget! (Your notes stay here for this round.)", (box) => {
      const ta = document.createElement("textarea");
      ta.className = "notes";
      ta.placeholder = "Like: painting says ① = stars on the map...";
      ta.value = run().notes || "";
      ta.addEventListener("input", () => { run().notes = ta.value; save(); });
      box.appendChild(ta);
      setTimeout(() => ta.focus(), 50);
    });
  });

  // ---------- Level menu ----------
  function showMenu() {
    const box = $("levels");
    box.innerHTML = "";
    const add = (icon, title, text, btn, enabled, act) => {
      const d = document.createElement("div");
      d.className = "level";
      d.innerHTML = `<span class="ico">${icon}</span><span class="txt"><b>${title}</b>${text}</span>`;
      const b = document.createElement("button");
      b.type = "button"; b.textContent = btn; b.disabled = !enabled;
      b.addEventListener("click", act);
      d.appendChild(b);
      box.appendChild(d);
    };
    if (s.run) add("▶️", "Continue", `Level ${s.run.level}, room ${s.run.room + 1}`, "Continue", true, () => { $("startScreen").hidden = true; held = null; render(); say("Welcome back! Find the clues. 🔍"); });
    add("🧭📚", "Level 1 ⚡ exciting", `2 rooms: the Explorer's Bedroom and the Secret Library${s.best[1] ? `<br>Best: ${timeText(s.best[1])}` : ""}`, s.run && s.run.level === 1 ? "Start over" : "Play", true, () => startLevel(1));
    add("👻🧟🦇", "Level 2 👻 creepy", s.unlocked >= 2 ? `3 rooms: the Haunted Ballroom, the Mad Scientist's Lab and the Clock Tower Attic${s.best[2] ? `<br>Best: ${timeText(s.best[2])}` : ""}` : "🔒 Escape Level 1 in under 1 hour to unlock it!",
      s.run && s.run.level === 2 ? "Start over" : "Play", s.unlocked >= 2, () => startLevel(2));
    $("startScreen").hidden = false;
  }
  $("menuBtn").addEventListener("click", () => { if ($("lookScreen").hidden && $("storyScreen").hidden) showMenu(); });

  // Every second: count the time in this round, and sometimes something surprising happens!
  setInterval(() => {
    if (!s || !s.run || document.hidden || !$("startScreen").hidden) return;
    s.run.secs++;
    if (s.run.secs % 10 === 0) save();
    renderTime();
    if (!paused()) {
      scareIn--;
      if (scareIn <= 0) { scareIn = 40 + Math.random() * 30; scare(); }
    }
  }, 1000);

  s = load() || fresh();
  if (typeof s.coins !== "number") s.coins = 0;
  if (typeof s.hints !== "number") s.hints = FREE_HINTS;
  if (typeof s.sound !== "boolean") s.sound = true;
  renderMoney();
  renderSound();
  showMenu();
  renderInv();
})();
