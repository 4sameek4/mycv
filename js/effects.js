/*
  Page effects
  1. Cursor swarm  - a cloud of small dots that buzz around and trail the mouse.
  2. Scroll reveal - sections fade/zoom in as they enter the screen and
                     fade/zoom out as they scroll past the top.

  Both are skipped for visitors who have "reduce motion" turned on in their
  system settings. The swarm is also skipped on touch screens (no mouse).
  To turn everything off, remove the <script src="js/effects.js"> line in index.html.
*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  /* ---------------------------------------------------------------- */
  /* 1. Cursor swarm                                                  */
  /* ---------------------------------------------------------------- */

  var SWARM = {
    count: 120,        // number of dots
    minSize: 0.7,     // smallest dot radius (px)
    maxSize: 1.8,     // largest dot radius (px)
    minOrbit: 1.6,    // closest a dot circles the cursor (px)
    maxOrbit: 8.4,   // farthest a dot circles the cursor (px)
    pull: 0.016,      // how strongly dots chase the cursor
    damping: 0.86,    // 0-1: higher = floatier, lower = snappier
    jitter: 0.6       // random buzzing
  };

  var hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (hasMouse) {
    var canvas = document.createElement('canvas');
    canvas.className = 'cursor-swarm';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var dpr = 1, w = 0, h = 0;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    var mouse = { x: w / 2, y: h / 2, active: false };
    var alpha = 0; // fades the swarm in/out when the mouse enters/leaves

    var dots = [];
    for (var i = 0; i < SWARM.count; i++) {
      dots.push({
        x: mouse.x,
        y: mouse.y,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        orbit: SWARM.minOrbit + Math.random() * (SWARM.maxOrbit - SWARM.minOrbit),
        spin: (0.01 + Math.random() * 0.035) * (Math.random() < 0.5 ? -1 : 1),
        lag: 0.55 + Math.random() * 0.9, // some dots keep up, some trail behind
        size: SWARM.minSize + Math.random() * (SWARM.maxSize - SWARM.minSize)
      });
    }

    window.addEventListener('mousemove', function (e) {
      if (!mouse.active) {
        // first move: start the dots at the cursor instead of flying in from the centre
        for (var j = 0; j < dots.length; j++) { dots[j].x = e.clientX; dots[j].y = e.clientY; }
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    });
    document.documentElement.addEventListener('mouseleave', function () { mouse.active = false; });

    function tick() {
      alpha += ((mouse.active ? 1 : 0) - alpha) * 0.08;
      ctx.clearRect(0, 0, w, h);

      if (alpha > 0.01) {
        ctx.fillStyle = '#ffffff'; // drawn white + "difference" blend = black on light areas, light on dark areas
        for (var k = 0; k < dots.length; k++) {
          var d = dots[k];
          d.angle += d.spin;
          var tx = mouse.x + Math.cos(d.angle) * d.orbit;
          var ty = mouse.y + Math.sin(d.angle) * d.orbit * 0.8;
          d.vx = (d.vx + (tx - d.x) * SWARM.pull * d.lag + (Math.random() - 0.5) * SWARM.jitter) * SWARM.damping;
          d.vy = (d.vy + (ty - d.y) * SWARM.pull * d.lag + (Math.random() - 0.5) * SWARM.jitter) * SWARM.damping;
          d.x += d.vx;
          d.y += d.vy;

          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------- */
  /* 2. Scroll reveal                                                 */
  /* ---------------------------------------------------------------- */

  var REVEAL = {
    selector: '.top-container > div:last-child, .profile, .skills > h2, .skill-row, .contact-me',
    enterDistance: 0.25, // fraction of screen height over which a section fades in
    exitDistance: 0.35,  // fraction of screen height over which a section fades out at the top
    riseFrom: 50,        // px a section rises from while fading in
    zoomIn: 0.92,        // starting scale when fading in
    zoomOut: 1.08        // scale it grows to while fading out at the top
  };

  var targets = Array.prototype.slice.call(document.querySelectorAll(REVEAL.selector));
  targets.forEach(function (el) { el.classList.add('reveal'); });

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); } // ease-out cubic

  var ticking = false;
  var firstPass = true; // the first pass sets every section, later passes skip off-screen ones
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      var r = el.getBoundingClientRect();
      if (!firstPass && (r.bottom < -100 || r.top > vh + 100)) continue; // off screen: skip the work

      // enter: 0 when the top edge is at the bottom of the screen, 1 once it is enterDistance in
      var enter = ease(clamp((vh - r.top) / (vh * REVEAL.enterDistance)));
      // exit: 1 while the bottom edge is well on screen, 0 when it reaches the top
      var exit = ease(clamp(r.bottom / (vh * REVEAL.exitDistance)));

      var transform;
      if (enter < 1) {
        transform = 'translateY(' + ((1 - enter) * REVEAL.riseFrom).toFixed(1) + 'px) scale(' +
          (REVEAL.zoomIn + (1 - REVEAL.zoomIn) * enter).toFixed(4) + ')';
      } else {
        transform = 'scale(' + (1 + (REVEAL.zoomOut - 1) * (1 - exit)).toFixed(4) + ')';
      }
      el.style.opacity = Math.min(enter, exit).toFixed(3);
      el.style.transform = transform;
    }
    firstPass = false;
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', function () { firstPass = true; requestUpdate(); });
  window.addEventListener('load', function () { firstPass = true; requestUpdate(); });
  update();
})();
