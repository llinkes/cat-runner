/* ============================================================
   CAT RUNNER — PINK PRESENTATION · interactions
   ============================================================ */
(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var total = slides.length;
  var current = 0;

  var prevBtn = document.getElementById('prevBtn');
  var nextBtn = document.getElementById('nextBtn');
  var fsBtn = document.getElementById('fsBtn');
  var dotsBox = document.getElementById('dots');
  var counter = document.getElementById('counter');
  var progress = document.getElementById('progress');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- navigation ---------------- */
  function pad(n) { return String(n).padStart(2, '0'); }

  function goTo(index, opts) {
    var next = Math.max(0, Math.min(total - 1, index));
    if (next === current) return;
    var old = slides[current];
    current = next;

    slides.forEach(function (s, i) { s.classList.toggle('active', i === current); });
    if (old) old.scrollTop = 0;
    slides[current].scrollTop = 0;

    updateHud();

    if (!opts || !opts.silent) {
      try { history.replaceState(null, '', '#slide-' + (current + 1)); } catch (e) {}
    }

    // lazy pause demo when leaving slide 2
    if (slides[current].id !== 'slide-2') stopDemo();
    else startDemo();
  }

  function updateHud() {
    if (progress) progress.style.width = ((current + 1) / total * 100) + '%';
    if (counter) counter.textContent = pad(current + 1) + ' / ' + pad(total);
    Array.prototype.forEach.call(dotsBox.children, function (d, i) {
      d.classList.toggle('on', i === current);
      d.setAttribute('aria-selected', i === current ? 'true' : 'false');
    });
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;
  }

  // build dots
  slides.forEach(function (slide, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot' + (i === 0 ? ' on' : '');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', 'Слайд ' + (i + 1));
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.addEventListener('click', function () { goTo(i); });
    dotsBox.appendChild(b);
  });

  prevBtn.addEventListener('click', function () { goTo(current - 1); });
  nextBtn.addEventListener('click', function () { goTo(current + 1); });

  // hash deep-link
  (function initFromHash() {
    var m = /#slide-(\d+)/.exec(location.hash || '');
    if (!m) { updateHud(); return; }
    var idx = Math.max(0, Math.min(total - 1, parseInt(m[1], 10) - 1));
    if (idx !== 0) {
      slides[0].classList.remove('active');
      slides[idx].classList.add('active');
      current = idx;
    }
    updateHud();
    if (current === 1) startDemo();
  })();

  // in-page anchors like #slide-1
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#slide-"]');
    if (!a) return;
    var n = parseInt(a.getAttribute('href').replace('#slide-', ''), 10);
    if (!isNaN(n)) { e.preventDefault(); goTo(n - 1); }
  });

  /* ---------------- keyboard ---------------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        e.preventDefault(); goTo(current + 1); break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault(); goTo(current - 1); break;
      case 'Home':
        e.preventDefault(); goTo(0); break;
      case 'End':
        e.preventDefault(); goTo(total - 1); break;
      case 'f': case 'F':
        toggleFullscreen(); break;
      case ' ':
      case 'Spacebar':
        // on slide 2 space = jump, elsewhere = next
        if (current === 1) { e.preventDefault(); triggerJump(); }
        else { e.preventDefault(); goTo(current + 1); }
        break;
      case 'ArrowUp':
        if (current === 1) { e.preventDefault(); triggerJump(); }
        break;
      case 'ArrowDown':
        if (current === 1) { e.preventDefault(); triggerDuck(); }
        break;
    }
  });

  /* ---------------- fullscreen ---------------- */
  function toggleFullscreen() {
    var el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  }
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);

  /* ---------------- swipe ---------------- */
  var touchX = 0, touchY = 0, touchT = 0;
  var deck = document.getElementById('deck');
  deck.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
    touchT = Date.now();
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (!e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    var dt = Date.now() - touchT;
    if (dt > 800) return;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      goTo(dx < 0 ? current + 1 : current - 1);
    }
  }, { passive: true });

  /* ---------------- toast ---------------- */
  var toast = document.getElementById('toast');
  var toastTitle = document.getElementById('toastTitle');
  var toastText = document.getElementById('toastText');
  var toastTimer = null;

  function showToast(title, text, ms) {
    toastTitle.textContent = title;
    toastText.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, ms || 2600);
  }

  /* ---------------- runner demo (slide 2) ---------------- */
  var demo = document.getElementById('gameDemo');
  var gdCat = document.getElementById('gdCat');
  var gdCatImg = document.getElementById('gdCatImg');
  var gdScore = document.getElementById('gdScore');
  var gdToast = document.getElementById('gdToast');

  var runFrames = ['assets/ginger_run_1.png', 'assets/ginger_run_2.png'];
  var runTick = 0;
  var runTimer = null;
  var scoreTimer = null;
  var score = 42;
  var jumping = false;
  var ducking = false;
  var firstJumpShown = false;

  function scoreText() {
    gdScore.textContent = String(score).padStart(5, '0');
  }
  scoreText();

  function animateRun() {
    if (jumping || ducking) return;
    runTick = (runTick + 1) % runFrames.length;
    gdCatImg.src = runFrames[runTick];
  }

  function startDemo() {
    if (!demo || runTimer) return;
    runTimer = setInterval(animateRun, reduceMotion ? 600 : 150);
    scoreTimer = setInterval(function () {
      score += 1;
      scoreText();
    }, 420);
  }
  function stopDemo() {
    clearInterval(runTimer); runTimer = null;
    clearInterval(scoreTimer); scoreTimer = null;
  }

  function triggerJump() {
    if (!demo || jumping) return;
    jumping = true;
    gdCat.classList.add('jumping');
    gdCatImg.src = 'assets/ginger_jump.png';

    if (!firstJumpShown) {
      firstJumpShown = true;
      gdToast.classList.add('show');
      setTimeout(function () { gdToast.classList.remove('show'); }, 2400);
      showToast('Достижение открыто', 'Первый прыжок — 1/8', 2800);
      score += 10; scoreText();
    }

    setTimeout(function () {
      gdCat.classList.remove('jumping');
      jumping = false;
      runTick = 0;
      gdCatImg.src = runFrames[0];
    }, reduceMotion ? 60 : 520);
  }

  function triggerDuck() {
    if (!demo || jumping || ducking) return;
    ducking = true;
    gdCat.classList.add('ducking');
    gdCatImg.src = 'assets/ginger_sit.png';
    setTimeout(function () {
      gdCat.classList.remove('ducking');
      ducking = false;
      gdCatImg.src = runFrames[0];
    }, reduceMotion ? 60 : 480);
  }

  if (demo) {
    demo.addEventListener('click', triggerJump);
    demo.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault(); triggerJump();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault(); triggerDuck();
      }
      e.stopPropagation();
    });
    var jumpBtn = document.getElementById('demoJump');
    var duckBtn = document.getElementById('demoDuck');
    if (jumpBtn) jumpBtn.addEventListener('click', function (e) { e.stopPropagation(); triggerJump(); });
    if (duckBtn) duckBtn.addEventListener('click', function (e) { e.stopPropagation(); triggerDuck(); });
  }

  if (current === 1) startDemo();

  /* ---------------- animated sprite strips ---------------- */
  var stripImgs = Array.prototype.slice.call(document.querySelectorAll('[data-runner]'));
  if (stripImgs.length) {
    setInterval(function () {
      stripImgs.forEach(function (img) {
        var frames = (img.getAttribute('data-runner') || '').split('|').filter(Boolean);
        if (frames.length < 2) return;
        var i = (parseInt(img.getAttribute('data-frame') || '0', 10) + 1) % frames.length;
        img.setAttribute('data-frame', String(i));
        img.src = frames[i];
      });
    }, reduceMotion ? 900 : 220);
  }

  /* ---------------- achievements: secret mode ---------------- */
  var lockToggle = document.getElementById('lockToggle');
  var achGrid = document.getElementById('achGrid');
  var secrets = false;

  if (lockToggle && achGrid) {
    lockToggle.addEventListener('click', function () {
      secrets = !secrets;
      achGrid.classList.toggle('secrets', secrets);
      lockToggle.textContent = secrets ? 'Скрыть «секреты»' : 'Показать «секреты»';
      lockToggle.classList.toggle('ghost', !secrets);
    });

    achGrid.addEventListener('click', function (e) {
      var card = e.target.closest('.ach-card');
      if (!card || !secrets) return;
      card.classList.toggle('revealed');
      if (card.classList.contains('revealed')) {
        showToast('Секрет раскрыт', card.getAttribute('data-title') || 'Достижение', 2200);
      }
    });

    achGrid.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('ach-card')) {
        e.preventDefault();
        e.target.click();
      }
    });
  }

  /* ---------------- keep demo sane on visibility change ---------------- */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopDemo();
    else if (current === 1) startDemo();
  });
})();
