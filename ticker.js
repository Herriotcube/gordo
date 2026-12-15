(function () {
  // Repeats the ticker's words so that they scroll without a gap, at the same speed however long they are.
  var track = document.querySelector(".track");
  if (!track) return;
  var first = track.querySelector("span");
  function fill() {
    while (track.children.length > 1) track.lastElementChild.remove();
    var width = first.getBoundingClientRect().width;
    if (!width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var half = Math.ceil(window.innerWidth / width) + 1;
    for (var i = 1; i < half * 2; i++) {
      var copy = first.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    }
    track.style.animationDuration = (width * half) / 60 + "s";
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fill);
  var last = window.innerWidth;
  window.addEventListener("resize", function () { if (window.innerWidth !== last) { last = window.innerWidth; fill(); } });
})();
