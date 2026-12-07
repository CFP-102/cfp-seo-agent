// Mobile menu toggle. Without JavaScript the footer still lists every page.
(function () {
  "use strict";
  var btn = document.querySelector(".menubtn");
  var nav = document.getElementById("mainnav");
  if (!btn || !nav) return;
  function set(open) {
    btn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  }
  btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { set(false); btn.focus(); } });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
})();
