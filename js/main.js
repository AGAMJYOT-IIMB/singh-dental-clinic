/* Singh Dental Clinic: site interactions
   1. Highlight the current page in the menu
   2. Live "Open now / Closed" status from the clinic's hours
   3. Clinic-hours table with today highlighted
   4. Scroll-reveal animations
   5. Service filters + "Book this" links
   6. Appointment form -> validated WhatsApp message
   7. Gallery lightbox, back-to-top button, footer year */
(function () {
  "use strict";
  var C = window.CLINIC || { hours: {} };
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  var fmt = function (t) { var m = toMin(t), h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return h + (mm ? ":" + String(mm).padStart(2, "0") : "") + " " + ap; };

  // 1. Active menu item
  var page = document.body.getAttribute("data-page");
  $$(".nav-link[data-page]").forEach(function (a) { if (a.getAttribute("data-page") === page) { a.classList.add("active"); a.setAttribute("aria-current", "page"); } });

  // 2. Open now / closed (uses the visitor's clock; clinic is in IST)
  function nowIST() { var d = new Date(); var utc = d.getTime() + d.getTimezoneOffset() * 60000; return new Date(utc + 330 * 60000); }
  function status() {
    var d = nowIST(), day = d.getDay(), m = d.getHours() * 60 + d.getMinutes(), slots = C.hours[day] || [];
    for (var i = 0; i < slots.length; i++) {
      if (m >= toMin(slots[i][0]) && m < toMin(slots[i][1])) return { open: true, text: "Open now · until " + fmt(slots[i][1]) };
    }
    for (var j = 0; j < slots.length; j++) if (m < toMin(slots[j][0])) return { open: false, text: "Closed now · opens " + fmt(slots[j][0]) + " today" };
    for (var k = 1; k <= 7; k++) {
      var nd = (day + k) % 7, ns = C.hours[nd] || [];
      if (ns.length) return { open: false, text: "Closed now · opens " + (k === 1 ? "tomorrow" : DAYS[nd]) + " " + fmt(ns[0][0]) };
    }
    return { open: false, text: "Call to check timings" };
  }
  function paintStatus() {
    var s = status();
    $$(".open-now-text").forEach(function (el) { el.textContent = s.text; });
    $$(".status-pill").forEach(function (el) { el.classList.toggle("open", s.open); el.classList.toggle("closed", !s.open); });
  }
  paintStatus(); setInterval(paintStatus, 60000);

  // 3. Hours table
  var table = $("#hoursTable");
  if (table) {
    var today = nowIST().getDay(), order = [1, 2, 3, 4, 5, 6, 0];
    order.forEach(function (d) {
      var tr = document.createElement("tr"); if (d === today) tr.className = "today";
      var slots = C.hours[d] || [];
      var td1 = document.createElement("td"); td1.textContent = DAYS[d] + (d === today ? " (today)" : "");
      var td2 = document.createElement("td"); td2.className = "text-end";
      td2.textContent = slots.length ? slots.map(function (s) { return fmt(s[0]) + " – " + fmt(s[1]); }).join(", ") : "Closed";
      tr.appendChild(td1); tr.appendChild(td2); table.appendChild(tr);
    });
  }

  // 4. Scroll reveal
  var els = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add("in"); }); }

  // 5. Service filters
  var filters = $$(".filter-btn");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      filters.forEach(function (b) { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", b === btn); });
      $$(".service-item").forEach(function (item) {
        var cats = (item.getAttribute("data-cat") || "").split(" ");
        item.classList.toggle("hide", f !== "all" && cats.indexOf(f) < 0);
      });
    });
  });

  // 6. Booking form -> WhatsApp
  var form = $("#bookingForm");
  if (form) {
    var date = $("#bDate"), sel = $("#bService");
    var t = nowIST(); date.min = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    var pre = new URLSearchParams(location.search).get("service");
    if (pre) $$("option", sel).forEach(function (o) { if (o.value === pre || o.textContent === pre) sel.value = o.value; });
    date.addEventListener("change", function () {
      var d = new Date(date.value + "T12:00"), closed = !(C.hours[d.getDay()] || []).length;
      date.setCustomValidity(closed ? "closed" : "");
      $("#dateFeedback").textContent = closed ? "The clinic is closed on " + DAYS[d.getDay()] + "s. Please pick another day." : "Please pick a date.";
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      date.dispatchEvent(new Event("change"));
      if (!form.checkValidity()) { form.classList.add("was-validated"); var bad = $(":invalid", form); if (bad) bad.focus(); return; }
      var d = new Date(date.value + "T12:00");
      var msg = "Hello " + (C.name || "Doctor") + ", I'd like to book an appointment.\n\n" +
        "Name: " + $("#bName").value.trim() + "\n" +
        "Mobile: " + $("#bPhone").value.trim() + "\n" +
        "Treatment: " + sel.value + "\n" +
        "Preferred date: " + d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) + "\n" +
        "Preferred time: " + $("input[name=bTime]:checked").value +
        ($("#bNote").value.trim() ? "\nNote: " + $("#bNote").value.trim() : "");
      window.open("https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });
  }

  // 7. Lightbox, back-to-top, year
  var lb = $("#lightbox");
  if (lb && window.bootstrap) {
    var modal = new bootstrap.Modal(lb), img = $("#lightboxImg");
    $$(".gallery-item img").forEach(function (im) {
      im.parentElement.addEventListener("click", function () { img.src = im.src; img.alt = im.alt; modal.show(); });
    });
  }
  var top = $("#toTop");
  if (top) {
    window.addEventListener("scroll", function () { top.classList.toggle("show", window.scrollY > 600); }, { passive: true });
    top.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  }
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
})();
