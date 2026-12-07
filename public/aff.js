"use strict";
// Site pages: pass a Digistore24 affiliate id (?aff=, ?cam=) on to the order links, build partner links,
// copy buttons. Nothing is stored; only text and link attributes are set (no HTML insertion).
(function () {
  var SAFE = /^[A-Za-z0-9_.-]{1,64}$/;
  var EN = document.documentElement.lang === "en";
  var T = EN
    ? { placeholder: "YOUR-ID/", bad: "Letters, digits, dot, dash and underscore only.", ok: "Done – share this link.", copied: "Copied ✓", copy: "Copy" }
    : { placeholder: "DEINE-ID/", bad: "Bitte nur Buchstaben, Ziffern, Punkt, Binde- und Unterstrich.", ok: "Fertig – diesen Link teilen.", copied: "Kopiert ✓", copy: "Kopieren" };
  var CHECKOUT = /^https:\/\/(www\.)?(digistore24\.com|checkout-ds24\.com)\//;
  var q = new URLSearchParams(location.search);
  var aff = q.get("aff"), cam = q.get("cam");
  if (aff && !SAFE.test(aff)) aff = null;
  if (cam && !SAFE.test(cam)) cam = null;

  if (aff) {
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i], href = a.getAttribute("href");
      try {
        var u;
        if (CHECKOUT.test(href)) u = new URL(href);
        // Keep the affiliate on every page of our site (not on API, data or download links), so a visitor who lands
        // on the home page and buys later from the pricing page is still attributed. Nothing is stored.
        else if (/^\/(?!\/|api\/|mcp|openapi|llms|\.well-known|examples\/)/.test(href) && !/\.(json|txt|js|css|svg|png|mjs)([?#]|$)/.test(href)) u = new URL(href, location.origin);
        else continue;
        u.searchParams.set("aff", aff);
        if (cam) u.searchParams.set("cam", cam);
        a.setAttribute("href", u.origin === location.origin ? u.pathname + u.search + u.hash : u.toString());
      } catch (e) { /* leave link as is */ }
    }
  }

  var input = document.getElementById("affid"), out = document.getElementById("afflink"), msg = document.getElementById("affmsg");
  if (input && out) {
    var base = out.textContent.replace(/(DEINE|YOUR)-ID\/$/, "");
    input.addEventListener("input", function () {
      var v = input.value.trim();
      if (!v) { out.textContent = base + T.placeholder; msg.textContent = ""; return; }
      if (!SAFE.test(v)) { msg.textContent = T.bad; return; }
      msg.textContent = T.ok;
      out.textContent = base + v + "/";
    });
  }

  var copies = document.querySelectorAll("[data-copy]");
  for (var c = 0; c < copies.length; c++) copies[c].addEventListener("click", function () {
    var b = this, src = document.getElementById(b.getAttribute("data-copy"));
    if (!src || !navigator.clipboard) return;
    navigator.clipboard.writeText(src.textContent).then(function () { b.textContent = T.copied; setTimeout(function () { b.textContent = T.copy; }, 2000); });
  });
})();
