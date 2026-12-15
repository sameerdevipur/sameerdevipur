const ANALYTICS_ID = "G-ND56G7GR4N";
const CONSENT_KEY = "analytics-consent";

// Blocked storage must not prevent the page from working without saved preferences.
function readPreference(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePreference(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removePreference(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // The next page load will continue without a persisted preference.
  }
}

// Navigation and display preferences
// ---------------------------------------------------------------------------

function initializeMenu() {
  const button = document.querySelector("#menu-toggle");
  const nav = button.closest("nav");
  const mobile = window.matchMedia("(max-width: 58rem)");

  function closeMenu() {
    button.setAttribute("aria-expanded", "false");
  }

  button.addEventListener("click", () => {
    const isOpen = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!isOpen));
  });

  nav.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      closeMenu();
      button.focus();
    }
  });

  // Do not reopen an old menu after rotating the device.
  mobile.addEventListener("change", closeMenu);
  nav.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) closeMenu();
  });
  button.hidden = false;
}

function initializeThemeToggle() {
  const root = document.documentElement;
  const toggle = document.querySelector("#theme-toggle");

  if (!toggle) {
    return;
  }

  function updateToggle() {
    const isDark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-pressed", String(isDark));
    toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  }

  toggle.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = nextTheme;
    writePreference("theme", nextTheme);
    updateToggle();
  });

  updateToggle();
  toggle.hidden = false;
}

// Keep Lund time independent of the visitor’s locale and daylight saving rules.
function initializeClock() {
  const clock = document.querySelector("#lund-time");
  if (!clock) return;

  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    minute: "2-digit",
  });

  function tick() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = time.format(now);
    clock.hidden = false;
    window.setTimeout(tick, 60000 - (now.getTime() % 60000));
  }

  tick();
}

// Game notes stay readable if scripts are disabled or fail to load.
function initializeDisclosures() {
  document.querySelectorAll(".game-entry").forEach((entry, index) => {
    const button = entry.querySelector(".read-more-btn");
    const panel = entry.querySelector(".expand-content");
    if (!button || !panel) return;

    panel.id = `game-details-${index + 1}`;
    panel.hidden = true;
    button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", "false");
    button.hidden = false;

    button.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      button.setAttribute("aria-expanded", String(!panel.hidden));
      button.textContent = panel.hidden ? "Read more" : "Read less";
    });
  });
}

// Analytics and consent
// ---------------------------------------------------------------------------

function prepareConsentMode() {
  // Queue the default consent settings before requesting the analytics script.
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
  });
}

function loadAnalytics() {
  window[`ga-disable-${ANALYTICS_ID}`] = false;
  if (document.querySelector(`script[data-analytics-id="${ANALYTICS_ID}"]`)) {
    window.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }

  prepareConsentMode();
  window.gtag("consent", "update", {
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  window.gtag("config", ANALYTICS_ID, {
    anonymize_ip: true,
  });

  const script = document.createElement("script");
  script.async = true;
  script.dataset.analyticsId = ANALYTICS_ID;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.append(script);
}

function disableAnalytics() {
  window[`ga-disable-${ANALYTICS_ID}`] = true;
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
  }

  // Try both host-only cookies and cookies set explicitly for this hostname.
  let cookies;
  try {
    cookies = document.cookie;
  } catch {
    // Browsers that block cookies can also throw when reading them.
    return;
  }

  cookies.split(";").forEach((cookie) => {
    const name = cookie.split("=")[0].trim();

    if (name === "_ga" || name.startsWith("_ga_")) {
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}; SameSite=Lax`;
    }
  });
}

function initializeAnalyticsConsent() {
  const banner = document.querySelector("#analytics-consent");
  const status = document.querySelector("#analytics-status");
  const resetButton = document.querySelector("[data-reset-consent]");
  const globalPrivacyControl = navigator.globalPrivacyControl === true;
  let preference = readPreference(CONSENT_KEY);

  if (status) status.hidden = false;
  if (resetButton) resetButton.hidden = globalPrivacyControl;

  // The browser's privacy signal takes precedence over a saved opt-in.
  if (globalPrivacyControl && preference !== "denied") {
    preference = "denied";
    writePreference(CONSENT_KEY, preference);
  }

  function updateStatus() {
    if (!status) {
      return;
    }

    if (globalPrivacyControl) {
      status.textContent =
        "Analytics is disabled because your browser sends a Global Privacy Control signal.";
    } else if (preference === "granted") {
      status.textContent = "Analytics is currently allowed.";
    } else if (preference === "denied") {
      status.textContent = "Analytics is currently disabled.";
    } else {
      status.textContent = "No analytics preference has been saved.";
    }
  }

  function showBanner() {
    if (banner && !globalPrivacyControl) {
      banner.hidden = false;
    }
  }

  if (preference === "granted" && !globalPrivacyControl) {
    loadAnalytics();
  } else if (preference !== "denied") {
    showBanner();
  }

  banner?.querySelectorAll("[data-consent]").forEach((button) => {
    button.addEventListener("click", () => {
      preference = button.dataset.consent;
      writePreference(CONSENT_KEY, preference);
      banner.hidden = true;

      if (preference === "granted") {
        loadAnalytics();
      } else {
        disableAnalytics();
      }

      updateStatus();
    });
  });

  resetButton?.addEventListener("click", () => {
    disableAnalytics();
    removePreference(CONSENT_KEY);
    preference = null;
    updateStatus();
    showBanner();
    banner?.querySelector("button")?.focus();
  });

  updateStatus();
}

document.addEventListener("DOMContentLoaded", () => {
  initializeMenu();
  initializeThemeToggle();
  initializeDisclosures();
  initializeAnalyticsConsent();
  initializeClock();
});
