(function () {
  // The buttons appear once the visitor scrolls, and the one for the part of the page on screen is highlighted.
  var nav = document.querySelector(".nav");
  var links = [].slice.call(document.querySelectorAll(".nav a"));
  var parts = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });

  function mark() {
    nav.classList.toggle("show", window.scrollY > 80);
    var now = 0;
    parts.forEach(function (part, i) {
      if (part.getBoundingClientRect().top < window.innerHeight * .4) now = i;
    });
    links.forEach(function (a, i) {
      if (i === now) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  window.addEventListener("scroll", mark, { passive: true });
  window.addEventListener("resize", mark);
  mark();
})();
