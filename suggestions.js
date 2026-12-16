(function () {
  // Suggestions are stored in a Google Form and read back from its linked Google Sheet.
  // To remove one, delete its row in the sheet.
  var FORM = "https://docs.google.com/forms/d/e/1FAIpQLSdl7uLRPWWXGYAxwdHspcjwd-SCAUFKgzsH6TzjJVCNF3Gd3w/formResponse";
  var SHEET = "https://docs.google.com/spreadsheets/d/1Djg3RPeGPrR8h_rNawmP447xUfQoKGbtgbWADiZskmo/gviz/tq";
  var ENTRY = { who: 1596652471, place: 1763587559, comments: 1581825333, address: 902330332, website: 26195696, timing: 1056362597 };
  var COLUMNS = ["time", "who", "place", "comments", "address", "website", "timing"]; // order in the sheet
  var SHOWN = [["who", "Who"], ["place", "Place"], ["timing", "Timing"], ["address", "Address"], ["website", "Website"], ["comments", "Comments"]];

  var form = document.getElementById("suggest");
  var status = document.getElementById("suggest-status");
  var box = document.getElementById("suggestions");
  var button = form.querySelector("button");
  var names = Array.prototype.map.call(form.elements.who.options, function (o) { return o.value; }).filter(Boolean);
  var timings = Array.prototype.map.call(form.elements.timing.options, function (o) { return o.value; }).filter(Boolean);
  names.push("Gary", "Gary / Buzz"); // earlier versions of "Gary (Buzz)" in the form

  function clean(text) { return String(text == null ? "" : text).replace(/​/g, "").trim(); }

  function toUrl(text) {
    if (!text) return null;
    try {
      var url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/]+:\d+/.test(text) ? text : "https://" + text);
      return /^https?:$/.test(url.protocol) && /\.[a-z0-9-]{2,}$/i.test(url.hostname) && !/\s/.test(text) ? url : null;
    } catch (e) { return null; }
  }

  function say(text, isError) { status.textContent = text; status.className = isError ? "error" : ""; }

  function toItems(reply) {
    if (!reply || reply.status === "error" || !reply.table) throw new Error("sheet");
    return reply.table.rows.map(function (row) {
      var item = {};
      COLUMNS.forEach(function (key, i) {
        var cell = row.c[i];
        item[key] = cell ? clean(key === "time" || cell.f == null ? cell.v : cell.f) : "";
      });
      return item;
    }).filter(function (item) { return names.indexOf(item.who) > -1 && item.place && item.comments; });
  }

  // Try a plain request first, then fall back to loading the sheet as a script.
  function load() {
    return fetch(SHEET + "?headers=1&_=" + Date.now(), { credentials: "omit" }).then(function (reply) {
      if (!reply.ok) throw new Error("sheet");
      return reply.text();
    }).then(function (text) {
      return toItems(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
    }).catch(loadAsScript);
  }

  function loadAsScript() {
    return new Promise(function (resolve, reject) {
      var name = "suggestions_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
      var script = document.createElement("script");
      var timer = setTimeout(function () { finish(); reject(new Error("timeout")); }, 12000);
      function finish() { clearTimeout(timer); window[name] = function () {}; script.remove(); }
      window[name] = function (reply) {
        finish();
        try { resolve(toItems(reply)); } catch (e) { reject(e); }
      };
      script.onerror = function () { finish(); reject(new Error("network")); };
      script.src = SHEET + "?headers=1&tqx=" + encodeURIComponent("responseHandler:" + name) + "&_=" + Date.now();
      document.head.appendChild(script);
    });
  }

  function el(tag, role, text) {
    var node = document.createElement(tag);
    if (role) node.setAttribute("role", role);
    if (text) node.textContent = text;
    return node;
  }

  // Grouped by timing, in the order of the form's menu, then by when each was submitted. No timing goes last.
  function byTiming(items) {
    function rank(item) { var i = timings.indexOf(item.timing); return i < 0 ? timings.length : i; }
    return items.map(function (item, i) { return { item: item, i: i }; }).sort(function (a, b) {
      return rank(a.item) - rank(b.item) || a.i - b.i;
    }).map(function (entry) { return entry.item; });
  }

  function render(items) {
    box.textContent = "";
    if (!items.length) { box.appendChild(el("p", "", "No suggestions yet. Be the first.")); return; }
    var table = el("table", "table");
    var head = el("thead", "rowgroup"), body = el("tbody", "rowgroup"), top = el("tr", "row");
    table.appendChild(el("caption", "", items.length + (items.length === 1 ? " suggestion" : " suggestions") + " so far...!"));
    SHOWN.forEach(function (column) { top.appendChild(el("th", "columnheader", column[1])); });
    head.appendChild(top);
    byTiming(items).forEach(function (item) {
      var row = el("tr", "row");
      SHOWN.forEach(function (column) {
        var key = column[0], cell = el("td", "cell"), url = key === "website" && toUrl(item.website);
        cell.setAttribute("data-label", column[1]);
        if (!item[key]) cell.className = "blank";
        if (url) {
          var link = el("a", "", url.hostname.replace(/^www\./, ""));
          if (link.textContent.length <= 22) link.className = "short";
          link.href = url.href; link.target = "_blank"; link.rel = "noopener noreferrer nofollow";
          cell.appendChild(link);
        } else { cell.textContent = item[key] || "–"; }
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
    table.appendChild(head); table.appendChild(body); box.appendChild(table);
  }

  function refresh() {
    return load().then(function (items) { render(items); return items; });
  }

  function same(a, b) {
    return ["who", "place", "timing", "comments", "address", "website"].every(function (key) {
      return clean(a[key]).replace(/\s+/g, " ") === clean(b[key]).replace(/\s+/g, " ");
    });
  }
  function count(items, sent) { return items.filter(function (item) { return same(item, sent); }).length; }
  function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

  // Google doesn't say whether a submission worked, so check that it has reached the sheet.
  function confirm(sent, before, tries) {
    return wait(1500).then(load).catch(function () { return null; }).then(function (items) {
      if (items && count(items, sent) > before) { render(items); return true; }
      return tries > 1 ? confirm(sent, before, tries - 1) : false;
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var sent = {};
    Object.keys(ENTRY).forEach(function (key) { sent[key] = clean(form.elements[key].value); });
    var missing = ["who", "place", "timing", "comments"].filter(function (key) { return !sent[key]; })[0];
    if (missing) {
      say({ who: "Choose your name.", place: "Add the name of the place.", timing: "Choose a time.", comments: "Add a comment." }[missing], true);
      return form.elements[missing].focus();
    }
    if (sent.website) {
      var url = toUrl(sent.website);
      if (!url) { say("Check the website address. It should look like appia.asia.", true); return form.elements.website.focus(); }
      sent.website = url.href;
    }
    var data = new URLSearchParams();
    Object.keys(ENTRY).forEach(function (key) {
      // A hidden character stops the sheet turning names such as "1881" into numbers.
      data.append("entry." + ENTRY[key], sent[key] && !/[^\d\s.,:/+-]/.test(sent[key]) ? "​" + sent[key] : sent[key]);
    });
    button.disabled = true;
    say("Adding your suggestion…");
    load().catch(function () { return []; }).then(function (items) {
      var before = count(items, sent);
      return fetch(FORM, { method: "POST", mode: "no-cors", body: data }).then(function () { return confirm(sent, before, 8); });
    }).then(function (added) {
      if (added) {
        form.elements.place.value = form.elements.timing.value = form.elements.address.value = form.elements.website.value = form.elements.comments.value = "";
        say("Added. Thanks, " + sent.who.replace(/ \(.*/, "") + ".");
      } else {
        say("We couldn’t confirm that it was added. Refresh the page to check before you try again.", true);
      }
    }).catch(function () {
      say("That didn’t send. Check your connection and try again.", true);
    }).then(function () { button.disabled = false; });
  });

  function firstLoad() {
    return refresh().catch(function () {
      if (!box.querySelector("table")) box.textContent = "Suggestions couldn’t be loaded. Refresh the page to try again.";
    });
  }

  // The table arriving pushes the page down, so a link such as /#wedding is lined up again, unless the visitor has moved on.
  var moved = false;
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (type) {
    window.addEventListener(type, function () { moved = true; }, { once: true, passive: true });
  });
  firstLoad().then(function () {
    var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target && !moved) target.scrollIntoView();
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !button.disabled) firstLoad(); });
})();
