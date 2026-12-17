(function () {
  // Each line of the ticker crosses the screen once, then the band changes colour and the next line follows.
  var SPEED = window.innerWidth < 640 ? 190 : 300; // pixels a second: a bigger number is faster
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  [].forEach.call(document.querySelectorAll(".ticker"), run);
  function run(band) {
    if (!band.animate) return;
    var lines = [].slice.call(band.querySelectorAll("span"));
    var turn = 0, moving;
    band.classList.add("moving");
    function next() {
      var line = lines[turn % lines.length];
      turn++;
      band.style.backgroundColor = line.style.backgroundColor;
      var start = band.offsetWidth, end = -line.offsetWidth;
      var from = start, to = end;
      if (band.dataset.direction === "right") { from = end; to = start; } // left to right
      moving = line.animate(
        [{ transform: "translateX(" + from + "px)" }, { transform: "translateX(" + to + "px)" }],
        { duration: (start - end) / SPEED * 1000 }
      );
      moving.onfinish = next;
    }
    band.addEventListener("mouseenter", function () { if (moving) moving.pause(); });
    band.addEventListener("mouseleave", function () { if (moving) moving.play(); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(next);
  }
})();
