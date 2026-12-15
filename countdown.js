(function () {
  // 07:00 on Friday 18 December 2026 in Bangkok (UTC+7), whatever time zone the visitor is in.
  var target = Date.parse("2026-12-18T07:00:00+07:00");
  var box = document.querySelector(".countdown");
  var sizes = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
  var timer;

  function tick() {
    var left = Math.ceil((target - Date.now()) / 1000);
    if (left <= 0) {
      box.innerHTML = '<p class="now">The stag do has started!</p>';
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
})();
