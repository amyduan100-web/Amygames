// "What's new?" pop-up on the home page.
// When something new comes out, add it to the TOP of this list with the next number.
// Anyone who hasn't seen it yet gets a pop-up the next time they visit.
(function () {
  "use strict";
  const NEWS = [
    { n: 13, date: "December 2026", icon: "🧊🐻‍❄️", title: "New HARD game: Lost in the Arctic!",
      text: "Your plane crashed in the frozen Arctic. Keep warm by the fire, melt snow to drink, build an igloo, ice-fish and hunt. Watch out for polar bears, thin ice and blizzards! Can you survive until the rescue plane comes?",
      link: "games/arctic/index.html", play: "Play Lost in the Arctic" },
    { n: 12, date: "December 2026", icon: "🚀👽", title: "New Planet: visit your alien friend's planet!",
      text: "Ask your alien friend \"🪐 Where is your home planet?\" and they'll put it on your star map with a 👽. Next time you look for a new home, land there: your friend and their family are waiting, and you're still best friends!",
      link: "games/new-planet/index.html", play: "Play New Planet" },
    { n: 11, date: "December 2026", icon: "🧪🫙", title: "Mad Lab: 3 new experiments!",
      text: "🥛 Magic milk (touch soap to the milk and the colours swirl!), 🫙 Lava lamp (drop the fizzy tablet in at just the right time) and 💎 Salt crystals (grow them for days, and shoo the cat away!).",
      link: "games/mad-lab/index.html", play: "Play Mad Lab" },
    { n: 10, date: "December 2026", icon: "🌙🐠", title: "Deep Sea: night dives and a home aquarium!",
      text: "On the deck, press 🌙 Wait for night. In the dark, glowing animals swim up from the deep, and there are new night animals like the flashlight fish and firefly squid! Keep your favourite catches in your own 🏠 aquarium, then turn the lights off to watch them glow.",
      link: "games/deep-sea/index.html", play: "Play Deep Sea" },
    { n: 9, date: "December 2026", icon: "🍰🧁", title: "New game: Real Bakery!",
      text: "Customers come in and order. Bake it the real way: weigh the flour, crack the eggs gently (or fish out the shell!), whisk, knead, and take it out of the oven when it's golden. Learn cupcakes, pancakes, bread, pizza and birthday cakes!",
      link: "games/bakery/index.html", play: "Play Real Bakery" },
    { n: 8, date: "December 2026", icon: "🧙‍♀️🛠️", title: "Good Witch: the Fix spell!",
      text: "The witch now remembers two spells: 🔥 Fire and 🛠️ Fix. Fix your broken wand at the start, then drag your spells into it. Every new spell from a master goes into your wand too. And the storm broke things on every island: shoot them with Fix (press 2) to fix them and get coins!",
      link: "games/good-witch/index.html", play: "Play Good Witch" },
    { n: 7, date: "December 2026", icon: "🧪📄", title: "Mad Lab: instruction papers!",
      text: "Every experiment now comes with an instruction paper: what you need, and every step. Forgot a step? Click 📄 Instructions to read it again.",
      link: "games/mad-lab/index.html", play: "Play Mad Lab" },
    { n: 6, date: "December 2026", icon: "🧪🎈", title: "Mad Lab: do it with your hands!",
      text: "Every experiment is real now: rub the balloon on a wool jumper and stick it to the wall, carry the spoon without spilling, tip the bottle to pour, squeeze the dropper, paint a secret message and heat it with a candle — but don't burn it!",
      link: "games/mad-lab/index.html", play: "Play Mad Lab" },
    { n: 5, date: "December 2026", icon: "🚀📡", title: "New Planet: call from your radio tower!",
      text: "Click your 📡 radio tower and press the green Call button to talk to your other towns, send them supply rockets, trade with space traders, or find alien friends.",
      link: "games/new-planet/index.html", play: "Play New Planet" },
    { n: 4, date: "December 2026", icon: "🧪🌋", title: "New game: Mad Lab!",
      text: "Do 11 real experiments the way you really do them — scoop the powder into the bowl, pour the liquid up to the line, stir it with a spoon, then step back. Charge a crowd to watch, buy a better lab, and become a scientist.",
      link: "games/mad-lab/index.html", play: "Play Mad Lab" },
    { n: 3, date: "December 2026", icon: "🧙‍♀️🍞", title: "Good Witch: bread heals you!",
      text: "No more hunger bar! The good witch never gets hungry now. Eat a bread (press B) to get back 1 heart ❤️.",
      link: "games/good-witch/index.html", play: "Play Good Witch" },
    { n: 2, date: "December 2026", icon: "⚓🪙", title: "Sunken treasure in Deep Sea!",
      text: "Every place in Deep Sea now has a real shipwreck! Swim over gold coins, find gems, rings and old jars, and open the treasure chest to find a golden crown.",
      link: "games/deep-sea/index.html", play: "Find the treasure" },
    { n: 1, date: "December 2026", icon: "🤿🐙", title: "New game: Deep Sea!",
      text: "Dive under the sea, catch fish and sell them! Explore 5 real places, learn about real sea animals, make animal friends and dig for crabs on the beach.",
      link: "games/deep-sea/index.html", play: "Play Deep Sea" },
  ];
  const KEY = "amygames.newsSeen";
  let seen = 0;
  try { seen = +localStorage.getItem(KEY) || 0; } catch (e) { /* ok */ }
  const newest = NEWS[0].n;

  const box = document.createElement("div");
  box.className = "news-back";
  box.hidden = true;
  box.innerHTML = `<div class="news" role="dialog" aria-modal="true" aria-labelledby="newsTitle">
    <h2 id="newsTitle">✨ What's new?</h2><div class="news-list"></div>
    <button type="button" class="btn news-ok">Got it!</button></div>`;
  document.body.appendChild(box);
  const list = box.querySelector(".news-list");

  function show(all) {
    const items = all ? NEWS : NEWS.filter((x) => x.n > seen).slice(0, 3);
    list.innerHTML = items.map((x) => `<article class="news-item${x.n > seen ? " fresh" : ""}">
      <div class="news-icon">${x.icon}</div><div><h3>${x.title}${x.n > seen ? ' <span class="news-tag">NEW</span>' : ""}</h3>
      <p>${x.text}</p><p class="news-foot"><a class="btn" href="${x.link}">${x.play}</a> <span>${x.date}</span></p></div></article>`).join("");
    box.hidden = false;
    box.querySelector(".news").scrollTop = 0; // always start at the newest item
    box.querySelector(".news-ok").focus({ preventScroll: true });
    // Once you've seen the news, it won't pop up again next time (even if you didn't click "Got it!")
    try { localStorage.setItem(KEY, String(newest)); } catch (e) { /* ok */ }
  }
  function close() {
    box.hidden = true;
    seen = newest;
    try { localStorage.setItem(KEY, String(newest)); } catch (e) { /* ok */ }
    btn.classList.remove("has-new");
  }
  box.querySelector(".news-ok").addEventListener("click", close);
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });

  // A button at the top to see the news again any time
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "news-btn" + (newest > seen ? " has-new" : "");
  btn.textContent = "✨ What's new?";
  btn.addEventListener("click", () => show(true));
  document.querySelector(".site-header").appendChild(btn);

  if (newest > seen) setTimeout(() => show(false), 400);
})();
