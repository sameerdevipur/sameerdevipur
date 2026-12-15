// The heading always reads “Hi, I’m Sameer.” to assistive technology.
// Only the visual overlay cycles, with each word tagged for its own script.
(function initializeGreeting() {
  const greeting = document.querySelector(".greeting");

  // An older cached stylesheet has no animation rules. Keep the static heading
  // and leave autoplay available for the next load with the matching CSS.
  if (!greeting || !window.getComputedStyle(greeting).getPropertyValue("--greeting-step")) return;

  const button = greeting.querySelector("button");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sessionKey = "greeting-played";
  const greetings = [
    ["kn", "ನಮಸ್ಕಾರ"],
    ["hi", "नमस्ते"],
    ["ml", "നമസ്കാരം"],
    ["ta", "வணக்கம்"],
    ["te", "నమస్కారం"],
    ["sv", "Tjena"],
    ["zh-Hans", "你好"],
    ["ja", "こんにちは"],
    ["fr", "Bonjour"],
    ["de", "Hallo"],
    ["es", "Hola"],
  ];

  const words = greetings.map(([language, text], index) => {
    const word = document.createElement("span");
    word.lang = language;
    word.textContent = text + ",";
    word.setAttribute("aria-hidden", "true");
    word.style.setProperty("--order", index);
    return word;
  });
  button.append(...words);

  // Measure before transforms. Scaling preserves glyph proportions and never
  // changes the space occupied by the original English greeting.
  function fitWords() {
    const width = button.clientWidth;
    if (!width) return;

    const scales = words.map((word) => Math.min(1, width / word.offsetWidth));
    words.forEach((word, index) => {
      word.style.scale = scales[index];
    });
  }

  let autoplay;

  function play() {
    if (reducedMotion.matches || greeting.classList.contains("is-playing")) return;

    window.clearTimeout(autoplay);
    greeting.classList.add("is-playing");
    button.setAttribute("aria-label", "Stop greetings");
  }

  function stop() {
    window.clearTimeout(autoplay);
    greeting.classList.remove("is-playing");
    button.setAttribute("aria-label", "Replay greetings");
  }

  // Touch generates a pointer entry before a tap. Handle it only via click,
  // which also supports keyboard activation with Enter or Space.
  button.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") play();
  });
  button.addEventListener("click", () => {
    if (greeting.classList.contains("is-playing")) stop();
    else play();
  });
  button.addEventListener("keydown", (event) => {
    if (event.key === "Escape") stop();
  });

  words.at(-1).addEventListener("animationend", stop);
  window.addEventListener("pagehide", stop);
  reducedMotion.addEventListener("change", () => {
    stop();
    button.hidden = reducedMotion.matches;
  });

  button.hidden = reducedMotion.matches;

  // Refit on rotation, zoom, or a late font swap, including after a change
  // to the visitor's motion preference.
  const sizes = new window.ResizeObserver(fitWords);
  sizes.observe(button);
  words.forEach((word) => sizes.observe(word));

  // Leave “Hi” visible while the fonts load and briefly before the first swap.
  document.fonts.ready.then(() => {
    fitWords();
    if (reducedMotion.matches) return;
    try {
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, "1");
      autoplay = window.setTimeout(play, 600);
    } catch {
      // If session storage is blocked, the visitor can still replay manually.
    }
  });
})();
