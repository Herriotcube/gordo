(function () {
  // Each countdown runs to its data-target, which includes Bangkok's UTC+7, whatever time zone the visitor is in.
  var sizes = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };

  function start(box) {
    var target = Date.parse(box.getAttribute("data-target"));
    var timer;

    function tick() {
      var left = Math.ceil((target - Date.now()) / 1000);
      if (left <= 0) {
        var done = document.createElement("p");
        done.className = "now";
        done.textContent = box.getAttribute("data-done");
        box.textContent = "";
        box.appendChild(done);
        clearInterval(timer);
      } else {
        Object.keys(sizes).forEach(function (unit) {
          var n = Math.floor(left / sizes[unit]);
          left -= n * sizes[unit];
          var el = box.querySelector('[data-unit="' + unit + '"]');
          el.textContent = unit === "days" ? n : String(n).padStart(2, "0");
          el.nextElementSibling.textContent = n === 1 ? unit.slice(0, -1) : unit;
        });
      }
      box.hidden = false;
    }

    timer = setInterval(tick, 1000);
    tick();
  }

  Array.prototype.forEach.call(document.querySelectorAll(".countdown"), start);
})();
