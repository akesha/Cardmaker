/* Greeting Card Studio: entrance
 *
 * Shows one welcome card over the studio the first time someone arrives in a
 * browser tab. Pressing the button plays a short petal burst and lifts the
 * card away. It needs studio-theme.css for its looks.
 *
 * Load it in <head> WITHOUT "defer" or "async":
 *   <script src="studio-entrance.js"></script>
 * It has to run before the page paints so the studio never flashes on screen
 * ahead of the welcome card.
 *
 * To skip the entrance for one visit, add ?nointro to the address.
 */
(function () {
  "use strict";

  var KEY = "gcs-entered";
  var root = document.documentElement;

  // sessionStorage remembers "already welcomed" for this tab only, so a
  // refresh goes straight to the studio but a fresh visit gets the entrance.
  // Some browsers block storage (private modes, embedded previews), and a
  // blocked read throws, so every storage call is wrapped.
  var seen = false;
  try { seen = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
  if (seen || /[?&]nointro\b/.test(location.search)) return;

  // This class is what hides the studio (see the CSS). It is added here, in
  // script, on purpose: if this file fails to load, nothing gets hidden.
  root.classList.add("gcs-pending");

  var COPY = {
    eyebrow: "A little studio for kind words",
    title: "Greeting <em>Card</em> Studio",
    sub: "Tell five little helpers who it is for. They will write it, arrange it and draw it by hand.",
    button: "Open the studio",
    note: "made with ink, paper and a bit of help"
  };

  // An original line-drawn poppy. The CSS animates it: the stem draws on,
  // the leaves unfold, then the petals open one at a time.
  var POPPY =
    '<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">' +
    '<path class="gcs-stem" pathLength="100" d="M60 112 C58 92 66 80 61 58"/>' +
    '<path class="gcs-leaf" d="M60 96 C70 92 80 82 84 70 C72 72 62 82 60 96Z"/>' +
    '<path class="gcs-leaf r" d="M59 86 C50 84 41 76 38 66 C48 67 57 75 59 86Z"/>' +
    '<path class="gcs-petal p1" d="M61 60 C36 60 24 44 32 28 C48 24 60 40 61 60Z"/>' +
    '<path class="gcs-petal p2" d="M61 60 C86 60 98 44 90 28 C74 24 62 40 61 60Z"/>' +
    '<path class="gcs-petal p3" d="M61 60 C46 50 46 28 61 18 C76 28 76 50 61 60Z"/>' +
    '<path class="gcs-petal p4" d="M61 62 C44 64 34 54 36 44 C48 44 58 52 61 62 C64 52 74 44 86 44 C88 54 78 64 61 62Z"/>' +
    '<path class="gcs-vein" d="M61 54 C57 44 57 34 61 24 M54 54 C47 49 41 42 38 34 M68 54 C75 49 81 42 84 34"/>' +
    '<circle class="gcs-core" cx="61" cy="56" r="6.5"/>' +
    "</svg>";

  var DECO = [
    ["\u273F", "rgba(217,71,43,.34)", "8%", "14%", 44, -12, 0],
    ["\u273F", "rgba(217,71,43,.26)", "86%", "10%", 28, 12, 0.6],
    ["\u273F", "rgba(94,107,78,.34)", "13%", "78%", 56, 10, 1.2],
    ["\u273F", "rgba(217,71,43,.3)", "88%", "72%", 24, -15, 1.8],
    ["\u2726", "rgba(255,250,225,.95)", "22%", "30%", 16, 0, 0.3],
    ["\u2726", "rgba(255,250,225,.95)", "78%", "22%", 20, 0, 0.9],
    ["\u2726", "rgba(255,250,225,.95)", "68%", "86%", 12, 0, 1.5]
  ];

  function build() {
    try {
      var shell = document.querySelector(".studio-shell");

      var intro = document.createElement("div");
      intro.className = "gcs-intro";
      intro.setAttribute("role", "dialog");
      intro.setAttribute("aria-modal", "true");
      intro.setAttribute("aria-labelledby", "gcs-title");

      var deco = DECO.map(function (d) {
        return '<span class="gcs-deco" aria-hidden="true" style="color:' + d[1] +
          ";left:" + d[2] + ";top:" + d[3] + ";font-size:" + d[4] + "px;--r:" + d[5] +
          "deg;animation-delay:" + d[6] + 's">' + d[0] + "</span>";
      }).join("");

      intro.innerHTML =
        '<div class="gcs-wash" aria-hidden="true"></div>' +
        '<div class="gcs-glow" aria-hidden="true"></div>' + deco +
        '<section class="gcs-card"><div class="gcs-stage">' +
        '<div class="gcs-portrait">' + POPPY +
        '<span class="gcs-badge" aria-hidden="true">\u2726</span></div>' +
        '<div class="gcs-eyebrow">' + COPY.eyebrow + "</div>" +
        '<h2 class="gcs-title" id="gcs-title">' + COPY.title + "</h2>" +
        '<p class="gcs-sub">' + COPY.sub + "</p>" +
        '<button type="button" class="gcs-cta">' + COPY.button + "</button>" +
        '<div class="gcs-note">' + COPY.note + "</div>" +
        "</div></section>";

      var reveal = document.createElement("div");
      reveal.className = "gcs-reveal";
      reveal.setAttribute("aria-hidden", "true");

      document.body.appendChild(intro);
      document.body.appendChild(reveal);

      // "inert" takes the studio out of the tab order and away from screen
      // readers while the welcome card is the only thing to act on.
      if (shell) shell.inert = true;

      var cta = intro.querySelector(".gcs-cta");
      var opened = false;

      function open() {
        if (opened) return;
        opened = true;
        try { sessionStorage.setItem(KEY, "1"); } catch (e) {}

        burst(reveal);
        intro.classList.add("gcs-leave");
        root.classList.add("gcs-entering");
        root.classList.remove("gcs-pending");
        if (shell) shell.inert = false;
        document.removeEventListener("keydown", onKey);

        setTimeout(function () {
          intro.remove();
          reveal.remove();
          root.classList.remove("gcs-entering");
          // Land the visitor in the prompt box, ready to type.
          var input = document.querySelector(".prompt-input");
          if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
        }, 1500);
      }

      function onKey(e) {
        if (e.key === "Escape") open();
        // Keep Tab on the one button while the card is up.
        if (e.key === "Tab") { e.preventDefault(); cta.focus(); }
      }

      cta.addEventListener("click", open);
      document.addEventListener("keydown", onKey);
      cta.focus({ preventScroll: true });
    } catch (err) {
      // If anything goes wrong, never leave the studio hidden.
      root.classList.remove("gcs-pending");
    }
  }

  // A small seeded random generator. The same seed always gives the same
  // numbers, so the petals land in the same pleasing arrangement every time
  // instead of an occasional unlucky clump.
  function seeded(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function burst(layer) {
    var r = seeded(143);
    var colors = ["#d9472b", "#f0a94e", "#ffd3c2", "#5e6b4e"];
    var shapes = ["petal", "ribbon", "spark", "petal"];
    var html = '<div class="w"></div><div class="s"></div><div class="h a"></div><div class="h b"></div>';
    for (var i = 0; i < 18; i++) {
      var shape = shapes[i % shapes.length];
      var size = 12 + r() * 18;
      if (shape === "spark") size *= 0.72;
      html += '<i class="gcs-p ' + shape + '" style="left:' + (7 + r() * 86) + "%;top:" + (10 + r() * 76) +
        "%;width:" + size + "px;height:" + size + "px;--pc:" + colors[i % colors.length] +
        ";--dx:" + (r() * 150 - 75) + "px;--dy:" + -(48 + r() * 108) + "px;--rot:" + (r() * 96 - 48) +
        "deg;--spin:" + (r() < 0.5 ? -1 : 1) * (55 + r() * 110) + "deg;--del:" + r() * 0.24 +
        "s;--dur:" + (0.78 + r() * 0.34) + 's"></i>';
    }
    layer.innerHTML = html;
    layer.classList.add("on");
    setTimeout(function () { layer.classList.remove("on"); }, 1300);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
