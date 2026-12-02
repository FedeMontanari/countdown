// Sea of Sorrow countdown — unofficial fan page.
// No third-party code, no network requests, no innerHTML: the page runs under a
// strict CSP with Trusted Types enforced, so all DOM writes use textContent.
"use strict";

(function () {
  const countdown = document.getElementById("countdown");
  if (!countdown) return;

  const target = Date.parse(countdown.dataset.target || "");
  if (Number.isNaN(target)) return;

  const fields = {
    days: countdown.querySelector('[data-unit="days"]'),
    hours: countdown.querySelector('[data-unit="hours"]'),
    minutes: countdown.querySelector('[data-unit="minutes"]'),
    seconds: countdown.querySelector('[data-unit="seconds"]'),
  };
  const arrived = document.getElementById("arrived");
  const label = document.getElementById("countdown-label");
  const releaseTime = document.getElementById("release-time");

  // Show the release moment in the visitor's own time zone.
  if (releaseTime) {
    try {
      const local = new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(target));
      releaseTime.textContent = local + " (estimated)";
    } catch (_) {
      /* keep the static UTC fallback */
    }
  }

  const pad = (n) => String(n).padStart(2, "0");
  let timer = 0;

  function tick() {
    const diff = target - Date.now();

    if (diff <= 0) {
      countdown.hidden = true;
      if (label) label.hidden = true;
      if (arrived) arrived.hidden = false;
      document.title = "Sea of Sorrow is out now";
      clearTimeout(timer);
      return;
    }

    const s = Math.floor(diff / 1000);
    fields.days.textContent = pad(Math.floor(s / 86400));
    fields.hours.textContent = pad(Math.floor((s % 86400) / 3600));
    fields.minutes.textContent = pad(Math.floor((s % 3600) / 60));
    fields.seconds.textContent = pad(s % 60);

    // Align updates to the next whole second so the display doesn't drift.
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  }

  tick();
})();

// Add to calendar. Browsers have no API to write to the user's calendar, so each
// platform gets its smoothest hand-off; everything else gets the menu.
//  - iOS / iPadOS: open the .ics inline. Safari (and every iOS browser, all WebKit)
//    shows the native "Add Event" sheet for the user's default calendar.
//  - Android: open Google Calendar's prefilled event page (the app can claim the link).
//  - Desktop / unknown: show the menu (Google, Apple, Outlook, .ics).
// Without JavaScript the button keeps its plain popovertarget and opens the menu.
(function () {
  const btn = document.getElementById("cal-btn");
  const menu = document.getElementById("cal-menu");
  const more = document.getElementById("cal-more");
  const google = document.getElementById("cal-google");
  if (!btn || !menu) return;

  const ua = navigator.userAgent || "";
  // iPadOS 13+ reports itself as a Mac; touch support tells them apart.
  const isIOS = /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);

  if (!isIOS && !isAndroid) return; // desktop: keep the menu behaviour

  btn.removeAttribute("popovertarget");
  if (more) more.hidden = false;

  btn.addEventListener("click", () => {
    if (isIOS) {
      location.assign("/sea-of-sorrow.ics");
    } else if (google) {
      window.open(google.href, "_blank", "noopener,noreferrer");
    }
  });
})();

(function () {
  const shareBtn = document.getElementById("share-btn");
  const shareMenu = document.getElementById("share-menu");
  const copyBtn = document.getElementById("copy-btn");
  const toast = document.getElementById("toast");
  if (!shareBtn) return;

  // Share only this page's own origin + path (never query strings or fragments).
  const url = location.origin + location.pathname;
  const text = "Hollow Knight: Silksong — Sea of Sorrow arrives December 11. Count down with me:";
  const title = "Sea of Sorrow Countdown";

  // Fill fallback share links. URLSearchParams handles all encoding.
  const setLink = (id, base, params) => {
    const a = document.getElementById(id);
    if (!a) return;
    const u = new URL(base);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    a.href = u.toString();
  };
  setLink("share-x", "https://x.com/intent/post", { text, url });
  setLink("share-bsky", "https://bsky.app/intent/compose", { text: text + " " + url });
  setLink("share-reddit", "https://www.reddit.com/submit", { url, title });
  setLink("share-wa", "https://wa.me/", { text: text + " " + url });

  let toastTimer = 0;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      say("Link copied. Spread the word across the seas.");
    } catch (_) {
      say("Couldn't copy automatically — the link is " + url);
    }
  }

  function openMenu() {
    if (shareMenu && typeof shareMenu.showPopover === "function") {
      shareMenu.showPopover();
    } else {
      copyLink();
    }
  }

  shareBtn.addEventListener("click", async () => {
    const data = { title, text, url };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // user closed the sheet
      }
    }
    openMenu();
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      await copyLink();
      if (shareMenu && typeof shareMenu.hidePopover === "function") shareMenu.hidePopover();
    });
  }
})();
