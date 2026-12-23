(function () {
  // The ilyCal heart, drawn in calendar squares like the app icon. Squares pop in from the centre out.
  var rows = [".XX...XX.", "XXXX.XXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."];
  document.querySelectorAll(".heartgrid").forEach(function (grid) {
    var html = "";
    rows.forEach(function (r, y) { r.split("").forEach(function (c, x) {
      var d = Math.round(Math.hypot(x - 4, y - 3) * 90);
      html += '<i class="' + (y === 3 && x === 4 ? "today" : c === "X" ? "on" : "") + '" style="--d:' + d + '"></i>';
    }); });
    grid.innerHTML = html;
  });

  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function type(el) {
    var text = el.textContent, n = 0;
    if (still) return;
    el.textContent = "";
    (function tick() { el.textContent = text.slice(0, ++n); if (n < text.length) setTimeout(tick, 34 + Math.random() * 40); })();
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll(".heartgrid").forEach(function (g) { g.classList.add("in"); });
      var t = e.target.querySelector("[data-type]"); if (t) setTimeout(function () { type(t); }, 500);
      seen.unobserve(e.target);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach(function (el) { seen.observe(el); });
  requestAnimationFrame(function () { document.querySelector(".hero .heartgrid").classList.add("in"); });

  // Live animated hero calendar: syncs in a shared plan, glides across days, and responds to clicks.
  var heroCal = document.querySelector(".hero-cal");
  if (heroCal) {
    var track = heroCal.querySelector(".hc-track");
    var pill = heroCal.querySelector(".hc-pill");
    var notice = heroCal.querySelector(".hc-notice");
    var added = heroCal.querySelector(".hc-added");
    var dayButtons = Array.prototype.slice.call(heroCal.querySelectorAll(".hc-day[data-day]"));
    var currentDay = "14";
    var synced = false;
    var paused = false;
    var userPinned = false;
    var timers = [];

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers.length = 0;
    }

    function offsetInTrack(el) {
      var top = 0, cur = el;
      while (cur && cur !== track) { top += cur.offsetTop; cur = cur.offsetParent; }
      return top;
    }

    function scrollToDay(day, instant) {
      var group = heroCal.querySelector('[data-group="' + day + '"]');
      if (!group) return;
      var pad = parseFloat(getComputedStyle(track).paddingTop) || 0;
      var y = Math.max(0, offsetInTrack(group) - pad);
      // Account for .hc-after upward shift when synced event is still hidden
      if (!synced && group.closest(".hc-after") && added) {
        y = Math.max(0, y - added.offsetHeight);
      }
      if (instant) {
        track.style.transition = "none";
        track.style.transform = "translateY(" + (-y) + "px)";
        void track.offsetWidth;
        track.style.transition = "";
      } else {
        track.style.transform = "translateY(" + (-y) + "px)";
      }
    }

    function selectDay(day, instant) {
      currentDay = String(day);
      dayButtons.forEach(function (btn) {
        var on = btn.dataset.day === currentDay;
        btn.setAttribute("aria-selected", on ? "true" : "false");
        if (on) {
          var col = Number(btn.dataset.col || 5);
          if (instant) {
            pill.style.transition = "none";
            pill.style.transform = "translateX(" + (col * 100) + "%)";
            void pill.offsetWidth;
            pill.style.transition = "";
          } else {
            pill.style.transform = "translateX(" + (col * 100) + "%)";
          }
        }
      });
      scrollToDay(currentDay, instant);
    }

    function setSynced(on, withNotice) {
      synced = on;
      heroCal.classList.toggle("synced", on);
      if (on && withNotice) {
        heroCal.classList.add("flash");
        notice.classList.add("show");
        timers.push(setTimeout(function () { heroCal.classList.remove("flash"); }, 1100));
        timers.push(setTimeout(function () { notice.classList.remove("show"); }, 2300));
      } else {
        heroCal.classList.remove("flash");
        notice.classList.remove("show");
      }
      if (currentDay === "15") scrollToDay("15", false);
    }

    // Position cleanly on Saturday Nov 14 immediately on first paint (zero jump)
    selectDay("14", true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { scrollToDay(currentDay, true); });
    }
    window.addEventListener("resize", function () { scrollToDay(currentDay, true); });

    function runCycle(firstRun) {
      if (still || paused || userPinned) return;
      clearTimers();
      var startDelay = firstRun ? 1900 : 1200;
      timers.push(setTimeout(function () {
        if (paused || userPinned) return;
        selectDay("14", false);
        setSynced(true, true);
      }, startDelay));
      timers.push(setTimeout(function () {
        if (paused || userPinned) return;
        selectDay("15", false);
      }, startDelay + 3400));
      timers.push(setTimeout(function () {
        if (paused || userPinned) return;
        selectDay("13", false);
      }, startDelay + 6800));
      timers.push(setTimeout(function () {
        if (paused || userPinned) return;
        // Reset synced state cleanly while scrolled away on Friday before gliding back to Saturday
        setSynced(false, false);
        selectDay("14", false);
      }, startDelay + 10000));
      timers.push(setTimeout(function () {
        runCycle(false);
      }, startDelay + 11400));
    }

    if (!still) {
      runCycle(true);
      heroCal.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        paused = true;
        clearTimers();
        notice.classList.remove("show");
      });
      heroCal.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        paused = false;
        userPinned = false;
        runCycle(false);
      });
    }

    dayButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        userPinned = true;
        clearTimers();
        notice.classList.remove("show");
        selectDay(btn.dataset.day, still);
      });
    });
  }

  // Agenda / Day / Week / Month: the phone flips to the real capture of that view.
  var notes = {
    agenda: "What’s next, with a face on every plan.",
    day: "Hour by hour. Overlaps sit side by side.",
    week: "Seven days, one screen.",
    month: "The big picture, with multi-day trips stretched across the days."
  };
  var card = document.querySelector(".switcher .flip-card"), note = document.querySelector(".view-note"), busy = false;
  function show(view) {
    card.querySelectorAll("img").forEach(function (img) {
      var on = img.dataset.view === view; img.classList.toggle("on", on); img.setAttribute("aria-hidden", on ? "false" : "true");
    });
    note.textContent = notes[view];
  }
  show("week");
  document.querySelectorAll(".views button").forEach(function (button) {
    button.addEventListener("click", function () {
      if (busy || button.getAttribute("aria-pressed") === "true") return;
      document.querySelectorAll(".views button").forEach(function (b) { b.setAttribute("aria-pressed", b === button ? "true" : "false"); });
      card.querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
      if (still) { show(button.dataset.view); return; }
      busy = true; card.classList.add("out");
      setTimeout(function () {
        show(button.dataset.view);
        card.classList.remove("out"); card.classList.add("back");
        void card.offsetWidth;
        card.classList.remove("back"); card.classList.add("in");
        setTimeout(function () { card.classList.remove("in"); busy = false; }, 440);
      }, 270);
    });
  });
})();
