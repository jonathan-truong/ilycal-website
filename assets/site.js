(function () {
  document.documentElement.classList.add("js");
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

  // Live animated hero calendar:
  // Original screen -> tap + -> Add Event sheet -> type -> expand details -> adjust -> save -> back with new event added.
  var heroCal = document.querySelector(".hero-cal");
  if (heroCal) {
    var track = heroCal.querySelector(".hc-track");
    var pill = heroCal.querySelector(".hc-pill");
    var added = heroCal.querySelector(".hc-added");
    var fab = heroCal.querySelector(".hc-fab");
    var dayButtons = Array.prototype.slice.call(heroCal.querySelectorAll(".hc-day[data-day]"));

    var placeholder = heroCal.querySelector(".hs-placeholder");
    var typedEl = heroCal.querySelector(".hs-typed");
    var caretEl = heroCal.querySelector(".hs-caret");
    var cardHead = heroCal.querySelector(".hs-card-head");
    var cardTitle = heroCal.querySelector(".hs-title");
    var sumTime = heroCal.querySelector(".hs-sum-time");
    var startChip = heroCal.querySelector(".hs-time-start");
    var startVal = startChip.querySelector("b");
    var endVal = heroCal.querySelector(".hs-time-end b");
    var junoRow = heroCal.querySelector('.hs-member[data-m="juno"]');
    var theoRow = heroCal.querySelector('.hs-member[data-m="theo"]');
    var saveBtn = heroCal.querySelector(".hs-save");

    var sentence = "Mini golf at 3pm at Sunset Greens";
    var currentDay = "14";
    var synced = false;
    var userPinned = false;
    var timers = [];

    function schedule(ms, fn) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers.length = 0;
    }

    function pulseTap(el) {
      var ring = el && el.querySelector(".hc-tap-ring");
      if (!ring) return;
      ring.classList.remove("pop");
      void ring.offsetWidth;
      ring.classList.add("pop");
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
        btn.setAttribute("aria-pressed", on ? "true" : "false");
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

    function resetSheet() {
      heroCal.classList.remove("sheet-open", "sheet-parsed", "sheet-expanded");
      fab.classList.remove("pressed");
      cardHead.classList.remove("pressed");
      saveBtn.classList.remove("ready", "pressed");
      placeholder.style.display = "";
      typedEl.textContent = "";
      caretEl.classList.remove("off");
      cardTitle.textContent = "Your event";
      sumTime.textContent = "2:00 PM – 3:00 PM";
      startChip.classList.remove("active");
      startVal.textContent = "3:00 PM";
      endVal.textContent = "4:00 PM";
      junoRow.classList.remove("checked", "tapped");
      theoRow.classList.remove("checked", "tapped");
    }

    function runFlow(firstRun) {
      if (still || userPinned) return;
      clearTimers();
      resetSheet();
      synced = false;
      heroCal.classList.remove("synced", "flash");
      selectDay("14", firstRun);

      var t = firstRun ? 1350 : 1200;

      // 1. Tap the + button
      schedule(t, function () {
        fab.classList.add("pressed");
        pulseTap(fab);
      });
      schedule(t + 160, function () {
        fab.classList.remove("pressed");
      });

      // 2. Open Add Event sheet
      t += 260;
      schedule(t, function () {
        heroCal.classList.add("sheet-open");
      });

      // 3. Type natural-language plan
      t += 520;
      var charDelay = 38;
      for (var i = 1; i <= sentence.length; i++) {
        (function (len, at) {
          schedule(at, function () {
            if (len === 1) {
              placeholder.style.display = "none";
              saveBtn.classList.add("ready");
            }
            typedEl.textContent = sentence.slice(0, len);
          });
        })(i, t + (i - 1) * charDelay);
      }

      // 3b. Natural-language parser updates preview card
      t += sentence.length * charDelay + 280;
      schedule(t, function () {
        cardTitle.textContent = "Mini golf";
        sumTime.textContent = "3:00 PM – 4:00 PM";
        heroCal.classList.add("sheet-parsed");
      });

      // 4. Tap plan card header to expand event details
      t += 950;
      schedule(t, function () {
        caretEl.classList.add("off");
        cardHead.classList.add("pressed");
        pulseTap(cardHead);
      });
      schedule(t + 150, function () {
        cardHead.classList.remove("pressed");
        heroCal.classList.add("sheet-expanded");
      });

      // 5a. Adjust start time (3:00 PM -> 3:30 PM, end -> 4:30 PM)
      t += 1050;
      schedule(t, function () {
        pulseTap(startChip);
        startChip.classList.add("active");
        startVal.textContent = "3:30 PM";
        endVal.textContent = "4:30 PM";
      });
      schedule(t + 560, function () {
        startChip.classList.remove("active");
      });

      // 5b. Adjust attendees (add Juno & Theo)
      t += 920;
      schedule(t, function () {
        junoRow.classList.add("tapped", "checked");
      });
      schedule(t + 260, function () {
        junoRow.classList.remove("tapped");
        theoRow.classList.add("tapped", "checked");
      });
      schedule(t + 520, function () {
        theoRow.classList.remove("tapped");
      });

      // 6. Tap "Add event" & dismiss sheet back to original calendar
      t += 860;
      schedule(t, function () {
        saveBtn.classList.add("pressed");
        pulseTap(saveBtn);
      });
      schedule(t + 180, function () {
        saveBtn.classList.remove("pressed");
        heroCal.classList.remove("sheet-open");
      });

      // 7. New event lands on Saturday Nov 14
      t += 460;
      schedule(t, function () {
        synced = true;
        heroCal.classList.add("synced", "flash");
      });
      schedule(t + 1250, function () {
        heroCal.classList.remove("flash");
      });

      // Calm hold on updated calendar, then loop cleanly
      schedule(t + 4000, function () {
        runFlow(false);
      });
    }

    // Position cleanly on Saturday Nov 14 on first paint
    selectDay("14", true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { scrollToDay(currentDay, true); });
    }
    window.addEventListener("resize", function () { scrollToDay(currentDay, true); });

    if (!still) {
      runFlow(true);
    }

    // Clicking + replays the add-event flow immediately
    fab.addEventListener("click", function () {
      if (still) return;
      userPinned = false;
      runFlow(false);
    });

    // Clicking a day in the week strip explores days directly on the calendar
    dayButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        userPinned = true;
        clearTimers();
        resetSheet();
        selectDay(btn.dataset.day, still);
      });
    });
  }

  // Agenda / Day / Week / Month: the phone flips to the real capture of that view.
  var notes = {
    agenda: "What’s up next, with a face on every plan.",
    day: "Hour by hour, with overlaps side by side.",
    week: "Seven days, one screen.",
    month: "The big picture — multi-day trips span right across the grid."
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
