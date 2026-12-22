/* ==========================================================================
   fx.js — micro-interaction dùng chung cho mọi trang (JS thuần, không thư viện)
   - Thanh tiến trình cuộn (mọi thiết bị)
   - Chuyển trang mượt: màn che trượt lên khi rời trang / trượt đi khi vào trang
   - Phản hồi khi nhấn nút (nảy nhẹ), có cả trên mobile
   - Eyebrow (chữ mono nhỏ) giải mã ký tự khi cuộn tới
   - Hiệu ứng theo cuộn (mục 5b): thẻ và màn hình nổi lên, ảnh lớn dựng thẳng, cột trôi lệch,
     chữ viền tô màu, đường kẻ kinh nghiệm, menu tự ẩn/hiện, dải chữ chạy theo tốc độ cuộn
   - Desktop: nút từ tính, thẻ dự án nghiêng 3D + ánh sáng, chữ tiêu đề nảy theo chuột,
     con trỏ tuỳ chỉnh cho các trang con, con trỏ co lại khi bấm
   - Bấm email: tự sao chép + thông báo nhỏ
   Tôn trọng prefers-reduced-motion: chỉ giữ thanh tiến trình và sao chép email.
   ========================================================================== */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mq = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var REDUCE = mq('(prefers-reduced-motion: reduce)');
  var FINE = mq('(hover: hover) and (pointer: fine)');
  var hasOwnCursor = !!doc.querySelector('.cursor-dot');

  /* ---------- CSS ---------- */
  var css = [
    '.fx-progress{position:fixed;top:0;left:0;right:0;height:2px;z-index:9980;pointer-events:none;background:var(--accent,#FF6B81);transform-origin:0 50%;transform:scaleX(0);will-change:transform}',
    '.fx-curtain{position:fixed;inset:0;z-index:9990;background:#0D060A;transform:translateY(100%);pointer-events:none;display:flex;align-items:center;justify-content:center;font-family:var(--display,sans-serif);font-weight:800;font-size:clamp(1.4rem,4vw,2.6rem);color:var(--accent,#FF6B81);letter-spacing:-.02em}',
    '.fx-curtain span{opacity:0;transform:translateY(30%);transition:opacity .3s .15s,transform .45s cubic-bezier(.2,1,.3,1) .15s}',
    '.fx-curtain.go{transform:none;pointer-events:auto;transition:transform .5s cubic-bezier(.76,0,.24,1)}',
    '.fx-curtain.go span{opacity:1;transform:none}',
    '@keyframes fxPress{0%{scale:1}35%{scale:.94}70%{scale:1.03}100%{scale:1}}',
    '.fx-press{animation:fxPress .42s cubic-bezier(.3,1.4,.4,1)}',
    '.fx-word{display:inline-block;white-space:nowrap}',
    '.fx-ch{display:inline-block;transition:transform .5s cubic-bezier(.3,1.8,.4,1),color .3s}',
    '.fx-ch.up{transform:translateY(-14%) rotate(-4deg)}',
    '.fx-ch.up2{transform:translateY(-6%)}',
    '.fx-tilt{position:relative}',
    '.fx-tilt::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(380px circle at var(--fx-x,50%) var(--fx-y,50%),rgba(255,255,255,.10),transparent 45%);opacity:0;transition:opacity .35s;z-index:3}',
    '.fx-tilt:hover::after{opacity:1}',
    '.fx-toast{position:fixed;left:50%;bottom:28px;z-index:9985;translate:-50% 0;font-family:var(--mono,monospace);font-size:.78rem;letter-spacing:.08em;background:var(--accent,#FF6B81);color:#150A0F;padding:12px 20px;border-radius:999px;box-shadow:0 14px 40px rgba(0,0,0,.4);opacity:0;transform:translateY(16px) scale(.96);transition:opacity .3s,transform .45s cubic-bezier(.3,1.5,.4,1);pointer-events:none}',
    '.fx-toast.show{opacity:1;transform:none}',
    /* hiệu ứng theo cuộn */
    '.fx-wait{opacity:0}',
    '@media print{.fx-wait{opacity:1}}',
    '.pager{overflow:hidden}',
    '.nav.fx-nav{transition:translate .5s cubic-bezier(.4,0,.2,1),padding .4s cubic-bezier(.4,0,.2,1),background-color .4s,backdrop-filter .4s,border-color .4s}',
    '.nav.fx-hide{translate:0 -110%}',
    '.fx-mq .marquee-track span{transform:skewX(var(--fx-skew,0deg))}',
    '.fx-fill{background:linear-gradient(var(--accent,#FF6B81),var(--accent,#FF6B81)) 0 0/0% 100% no-repeat;-webkit-background-clip:text;background-clip:text}',
    '.fx-row{position:relative}',
    '.fx-row::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--accent,#FF6B81);transform-origin:0 50%;transform:scaleX(var(--fx-line,0))}',
    '.fx-row .exp-time,.fx-row .exp-role{transition:color .4s,translate .6s cubic-bezier(.16,1,.3,1)}',
    '.fx-row.fx-on .exp-time{color:var(--accent,#FF6B81)}',
    '.fx-row.fx-on .exp-role{translate:12px 0}',
    /* con trỏ co lại khi bấm (dùng chung với con trỏ của trang chủ) */
    'body.fx-down .cursor-ring{width:30px;height:30px}',
    'body.fx-down .cursor-ring.is-view{width:78px;height:78px}',
    'body.fx-down .cursor-dot{width:14px;height:14px}'
  ];
  /* con trỏ cho trang con (trang chủ đã có sẵn) */
  if (!hasOwnCursor) css.push(
    '.cursor-dot,.cursor-ring{position:fixed;top:0;left:0;pointer-events:none;z-index:9999;border-radius:50%;opacity:0}',
    'body.has-cursor .cursor-dot,body.has-cursor .cursor-ring{opacity:1}',
    'body.has-cursor,body.has-cursor *{cursor:none!important}',
    '.cursor-dot{width:8px;height:8px;background:var(--accent,#FF6B81);transition:width .2s,height .2s}',
    '.cursor-ring{width:42px;height:42px;border:1px solid var(--accent,#FF6B81);display:flex;align-items:center;justify-content:center;transition:width .35s cubic-bezier(.3,1.4,.4,1),height .35s cubic-bezier(.3,1.4,.4,1),background .35s,border-color .4s}',
    '.cursor-ring span{font-family:var(--mono,monospace);font-size:11px;letter-spacing:.08em;color:#150A0F;opacity:0;transform:scale(.5);transition:.3s;white-space:nowrap}',
    '.cursor-ring.is-view{width:96px;height:96px;background:var(--accent,#FF6B81);border-color:transparent}',
    '.cursor-ring.is-view span{opacity:1;transform:scale(1)}',
    '.cursor-ring.is-link{width:64px;height:64px;background:color-mix(in srgb,var(--accent,#FF6B81) 14%,transparent)}'
  );
  var st = doc.createElement('style'); st.id = 'fx-css'; st.textContent = css.join('\n');
  doc.head.appendChild(st);

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var body = doc.body;

    /* ---------- 1. Thanh tiến trình cuộn ---------- */
    try {
      var bar = doc.createElement('div'); bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true');
      body.appendChild(bar);
      var ticking = false;
      var upd = function () {
        ticking = false;
        var max = (doc.documentElement.scrollHeight - innerHeight) || 1;
        bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (window.scrollY || root.scrollTop) / max)) + ')';
      };
      var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } };
      addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); addEventListener('load', req); upd();
    } catch (e) {}

    /* ---------- 2. Bấm email: sao chép + thông báo ---------- */
    var toast;
    function showToast(msg) {
      if (!toast) { toast = doc.createElement('div'); toast.className = 'fx-toast'; toast.setAttribute('role', 'status'); body.appendChild(toast); }
      toast.textContent = msg; toast.classList.add('show');
      clearTimeout(toast._t); toast._t = setTimeout(function () { toast.classList.remove('show'); }, 2200);
    }
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
      if (!a || !navigator.clipboard) return;
      var mail = a.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
      navigator.clipboard.writeText(mail).then(function () { showToast('Đã sao chép email ✓'); }, function () {});
    });

    if (REDUCE) return; /* ===== phần dưới đây là chuyển động ===== */

    /* ---------- 3. Chuyển trang mượt ---------- */
    try {
      var curtain = doc.createElement('div'); curtain.className = 'fx-curtain'; curtain.setAttribute('aria-hidden', 'true');
      curtain.innerHTML = '<span>KN®</span>';
      body.appendChild(curtain);
      doc.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
        var url; try { url = new URL(a.href, location.href); } catch (er) { return; }
        if (url.origin !== location.origin) return;
        var norm = function (p) { return p.replace(/index\.html?$/i, ''); };
        if (norm(url.pathname) === norm(location.pathname) && url.search === location.search) return; /* cùng trang, chỉ khác #hash */
        if (!/(\.html?|\/)$/i.test(url.pathname)) return; /* chỉ trang HTML, bỏ qua ảnh/tệp */
        e.preventDefault();
        try { sessionStorage.setItem('fxNav', '1'); } catch (er) {}
        curtain.classList.add('go');
        setTimeout(function () { location.href = url.href; }, 480);
      });
      /* quay lại bằng nút Back (bfcache): mở màn che */
      addEventListener('pageshow', function (e) { if (e.persisted) { curtain.classList.remove('go'); root.classList.remove('fx-enter'); } });
    } catch (e) {}

    /* ---------- 4. Phản hồi khi nhấn ---------- */
    var PRESS = 'a.see-all,.web-cta,.to-top,.chip,.switch a,.nav .back,.nav .logo,.socials a,.cta-mail a,.lb-btn,.nav-toggle,.card,.pager a,footer a';
    doc.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest(PRESS);
      if (!el) return;
      el.classList.remove('fx-press'); void el.offsetWidth; el.classList.add('fx-press');
    }, { passive: true });
    doc.addEventListener('animationend', function (e) { if (e.animationName === 'fxPress') e.target.classList.remove('fx-press'); });

    /* ---------- 5. Eyebrow giải mã ký tự khi cuộn tới ---------- */
    try {
      var GLYPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';
      var scramble = function (el) {
        var final = el.textContent, len = final.length, frame = 0, total = Math.min(28, 10 + len);
        el.setAttribute('aria-label', final);
        (function tick() {
          var out = '';
          for (var i = 0; i < len; i++) {
            var c = final.charAt(i);
            if (c === ' ' || frame / total > i / len + .02) out += c;
            else out += GLYPH.charAt((Math.random() * GLYPH.length) | 0);
          }
          el.textContent = out;
          if (++frame <= total) setTimeout(tick, 34); else { el.textContent = final; el.removeAttribute('aria-label'); }
        })();
      };
      var eyebrows = [].slice.call(doc.querySelectorAll('.eyebrow,.fg-title')).filter(function (el) { return !el.children.length && el.textContent.trim(); });
      if (eyebrows.length && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (ents) {
          ents.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); scramble(en.target); } });
        }, { rootMargin: '0px 0px -12% 0px' });
        eyebrows.forEach(function (el) { io.observe(el); });
      }
    } catch (e) {}

    /* ---------- 5b. Hiệu ứng theo cuộn ----------
       Hai kiểu: reveal() chạy một lần khi phần tử vào màn hình,
       scrub() bám theo vị trí cuộn (cuộn ngược thì chạy ngược).
       Phần tử chỉ bị ẩn khi còn nằm dưới màn hình, nên JS lỗi thì trang vẫn hiện đủ. */
    try {
      var WIDE = innerWidth > 860, EASE = 'cubic-bezier(.16,1,.3,1)';
      var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
      var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
      /* vị trí so với màn hình, không tính transform của chính phần tử */
      var topOf = function (el) { var p = el.offsetParent || body; return p.getBoundingClientRect().top + el.offsetTop; };

      /* --- reveal --- */
      var canReveal = 'IntersectionObserver' in window && !!Element.prototype.animate;
      var plays = new Map();
      var rio = canReveal && new IntersectionObserver(function (ents) {
        var order = 0;
        ents.forEach(function (en) {
          var el = en.target, passed = en.boundingClientRect.bottom < 0;
          if (!en.isIntersecting && !passed) return;
          rio.unobserve(el); el.classList.remove('fx-wait');
          if (!passed) plays.get(el)(el, Math.min(order++, 6) * 70);
          plays.delete(el);
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      var reveal = function (els, play) {
        if (!canReveal) return;
        els.forEach(function (el) {
          if (!el.offsetWidth || el.getBoundingClientRect().top < innerHeight * .92) return;
          el.classList.add('fx-wait'); plays.set(el, play); rio.observe(el);
        });
      };
      var anim = function (el, from, to, ms, delay) {
        if (el) el.animate([from, to], { duration: ms, delay: delay || 0, easing: EASE, fill: 'backwards' });
      };
      var wipe = function (el, r, ms, delay) {
        anim(el, { clipPath: 'inset(100% 0 0 0 round ' + r + ')' }, { clipPath: 'inset(0 0 0 0 round ' + r + ')' }, ms, delay);
      };

      /* thẻ ở trang danh mục: nổi lên, ảnh kéo màn từ dưới (dùng translate để không đụng hiệu ứng nghiêng) */
      reveal($$('.grid .card'), function (el, d) {
        anim(el, { opacity: 0, translate: '0 70px', scale: '.95' }, { opacity: 1, translate: '0 0', scale: '1' }, 900, d);
        wipe(el.querySelector('.media'), '0px', 1000, d + 80);
      });
      /* màn hình trong trang dự án: nổi lên lần lượt, chú thích trượt vào sau */
      reveal($$('.fg-item'), function (el, d) {
        anim(el, { opacity: 0, transform: 'translateY(80px) scale(.94)' }, { opacity: 1, transform: 'none' }, 950, d);
        anim(el.querySelector('figcaption'), { opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }, 700, d + 260);
      });
      /* dự án trước / tiếp: tên trượt vào từ hai phía */
      $$('.pager a').forEach(function (a, i) {
        reveal([a], function (el) {
          anim(el, { opacity: 0 }, { opacity: 1 }, 500);
          anim(el.querySelector('strong'), { transform: 'translateX(' + (i ? 60 : -60) + 'px)' }, { transform: 'none' }, 1000);
        });
      });
      /* trang chủ: ảnh chân dung, ảnh Web App (mobile), chip kỹ năng */
      reveal($$('.about-photo'), function (el) { wipe(el, '16px', 1300); });
      reveal($$('.sys-thumb'), function (el) { wipe(el, '12px', 1100, 120); });
      reveal($$('.chip'), function (el, d) {
        anim(el, { opacity: 0, scale: '.7', translate: '0 24px' }, { opacity: 1, scale: '1', translate: '0 0' }, 700, d);
      });

      /* --- scrub --- */
      var scrubs = [], srun = 0;
      /* target() trả về tiến độ 0..1, draw(p) vẽ; giá trị được làm mượt dần */
      var scrub = function (target, draw) { scrubs.push({ t: target, d: draw, v: null }); };
      var sframe = function () {
        var vh = innerHeight, busy = false;
        var goals = scrubs.map(function (s) { return clamp01(s.t(vh)); }); /* đọc hết rồi mới ghi */
        scrubs.forEach(function (s, i) {
          var g = goals[i], old = s.v;
          s.v = old === null || Math.abs(g - old) < .002 ? g : old + (g - old) * .16;
          if (s.v !== old) s.d(s.v);
          if (s.v !== g) busy = true;
        });
        srun = busy ? requestAnimationFrame(sframe) : 0;
      };
      var skick = function () { if (!srun) srun = requestAnimationFrame(sframe); };

      /* ảnh lớn đầu trang dự án: đang ngả ra sau thì dựng thẳng dậy */
      $$('.fg-hero').forEach(function (el) {
        el.style.transformOrigin = '50% 0';
        scrub(function (vh) { return (vh - topOf(el)) / (vh * .7); }, function (p) {
          var q = 1 - p;
          el.style.transform = q ? 'perspective(1200px) rotateX(' + (q * 16).toFixed(2) + 'deg) scale(' + (1 - q * .1).toFixed(4) + ')' : '';
        });
      });
      /* 3 dự án showcase: ảnh đầu mở rộng ra hết khung (các lát ảnh nối liền nên chỉ đụng lát đầu) */
      $$('.case-inner > img:first-child').forEach(function (el) {
        scrub(function (vh) { return (vh - topOf(el)) / (vh * .75); }, function (p) {
          var q = 1 - p;
          el.style.clipPath = q ? 'inset(0 ' + (q * 9).toFixed(2) + '% 0 ' + (q * 9).toFixed(2) + '% round ' + (q * 40).toFixed(1) + 'px)' : '';
        });
      });
      /* đầu trang con: chữ trôi lên và mờ dần, quầng sáng trôi chậm hơn */
      if (!doc.querySelector('.hero-title')) $$('.hero').forEach(function (hero) {
        var aura = hero.querySelector('.aura'), parts = $$('.eyebrow,h1,.lead', hero);
        scrub(function () { return -hero.getBoundingClientRect().top / (hero.offsetHeight || 1); }, function (p) {
          if (aura) aura.style.transform = 'translateY(' + (p * 35).toFixed(2) + '%)';
          parts.forEach(function (el, i) {
            el.style.transform = p ? 'translateY(' + (p * (70 - i * 22)).toFixed(1) + 'px)' : '';
            el.style.opacity = p ? (1 - p * .75).toFixed(3) : '';
          });
        });
      });
      /* lưới màn hình (desktop): các cột trôi lệch tốc độ, cuối lưới thì thẳng hàng */
      if (WIDE) $$('.fg-grid').forEach(function (grid) {
        var items = $$('.fg-item', grid), DRIFT = [0, 70, 24, 90, 44], cols = [];
        var measure = function () {
          var xs = [];
          cols = items.map(function (it) { var x = it.offsetLeft, i = xs.indexOf(x); return i < 0 ? xs.push(x) - 1 : i; });
        };
        measure(); addEventListener('resize', measure);
        if (items.length < 3) return;
        scrub(function (vh) { return (vh - topOf(grid)) / (grid.offsetHeight || 1); }, function (p) {
          items.forEach(function (it, i) {
            var y = (1 - p) * DRIFT[cols[i] % DRIFT.length];
            it.style.translate = y ? '0 ' + y.toFixed(1) + 'px' : '';
          });
        });
      });
      /* chữ viền ở tiêu đề trang chủ: màu nhấn tô dần từ trái sang */
      $$('.sec-head h2 .ghost,.cta-big a').forEach(function (el) {
        el.classList.add('fx-fill');
        scrub(function (vh) { return (vh * .88 - el.getBoundingClientRect().top) / (vh * .4); }, function (p) {
          el.style.backgroundSize = (p * 100).toFixed(1) + '% 100%';
        });
      });
      /* kinh nghiệm & chứng chỉ: đường kẻ chạy theo cuộn, dòng đang đọc được nhấn */
      $$('.exp-row').forEach(function (row) {
        row.classList.add('fx-row');
        scrub(function (vh) { return (vh * .92 - topOf(row) - row.offsetHeight) / (vh * .3); }, function (p) {
          row.style.setProperty('--fx-line', p.toFixed(3));
          row.classList.toggle('fx-on', p > .35 && p < .9);
        });
      });

      /* --- phản ứng theo tốc độ và hướng cuộn --- */
      var nav = doc.querySelector('.nav'), track = doc.querySelector('.marquee-track');
      var lastY = window.scrollY, turnY = lastY, down = true, vel = 0, mrun = 0, loop = null;
      if (nav) {
        nav.classList.add('fx-nav');
        nav.addEventListener('focusin', function () { nav.classList.remove('fx-hide'); });
      }
      if (track) {
        track.parentNode.classList.add('fx-mq');
        loop = track.getAnimations && track.getAnimations()[0];
        /* đẩy đồng hồ đi xa để chạy lùi không chạm điểm 0 */
        if (loop) loop.currentTime = 26000 * 400;
      }
      var mframe = function () {
        vel *= .92; if (Math.abs(vel) < .05) vel = 0;
        var v = Math.max(-7, Math.min(7, vel * .12));
        loop.playbackRate = v < -.4 ? v - 1 : 1 + Math.max(0, v);
        track.parentNode.style.setProperty('--fx-skew', (-v * 1.6).toFixed(2) + 'deg');
        mrun = vel ? requestAnimationFrame(mframe) : 0;
      };
      addEventListener('scroll', function () {
        var y = window.scrollY, dy = y - lastY; lastY = y;
        if (loop && y < innerHeight * 1.2) { vel = vel * .7 + dy * .3; if (!mrun) mrun = requestAnimationFrame(mframe); }
        /* menu trên cùng: ẩn khi cuộn xuống, hiện lại khi cuộn lên */
        if (nav) {
          if (dy && (dy > 0) !== down) { down = dy > 0; turnY = y - dy; }
          if (y < innerHeight * .5 || (!down && turnY - y > 12)) nav.classList.remove('fx-hide');
          else if (down && y - turnY > 60 && !body.classList.contains('menu-open')) nav.classList.add('fx-hide');
        }
        skick();
      }, { passive: true });
      addEventListener('resize', skick); addEventListener('load', skick); skick();
    } catch (e) { [].forEach.call(doc.querySelectorAll('.fx-wait'), function (el) { el.classList.remove('fx-wait'); }); }

    if (!FINE) return; /* ===== phần dưới đây chỉ dành cho chuột (desktop) ===== */

    /* ---------- 6. Con trỏ: co lại khi bấm; tạo con trỏ cho trang con ---------- */
    addEventListener('mousedown', function () { body.classList.add('fx-down'); });
    addEventListener('mouseup', function () { body.classList.remove('fx-down'); });
    if (!hasOwnCursor) {
      try {
        doc.querySelectorAll('.card,.pager a').forEach(function (el) { if (!el.hasAttribute('data-cursor')) el.setAttribute('data-cursor', 'view'); });
        doc.querySelectorAll('.fg-item .fg-img[role="button"]').forEach(function (el) { el.setAttribute('data-cursor', 'view'); el.setAttribute('data-cursor-label', 'Phóng to +'); });
        var dot = doc.createElement('div'); dot.className = 'cursor-dot';
        var ring = doc.createElement('div'); ring.className = 'cursor-ring'; ring.innerHTML = '<span>Xem →</span>';
        var label = ring.firstChild;
        body.appendChild(dot); body.appendChild(ring);
        var mx = -100, my = -100, rx = mx, ry = my, shown = false;
        addEventListener('mousemove', function (e) {
          mx = e.clientX; my = e.clientY;
          if (!shown) { shown = true; rx = mx; ry = my; body.classList.add('has-cursor'); }
        });
        doc.addEventListener('mouseleave', function () { body.classList.remove('has-cursor'); shown = false; });
        (function loop() {
          rx += (mx - rx) * .16; ry += (my - ry) * .16;
          dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)';
          ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
          requestAnimationFrame(loop);
        })();
        doc.addEventListener('mouseover', function (e) {
          var v = e.target.closest('[data-cursor="view"]');
          var l = e.target.closest('a,button,[role="button"],.chip');
          if (v) label.textContent = v.getAttribute('data-cursor-label') || 'Xem →';
          ring.classList.toggle('is-view', !!v);
          ring.classList.toggle('is-link', !v && !!l);
        });
      } catch (e) {}
    }

    /* ---------- 7. Nút từ tính ---------- */
    try {
      var MAG = '.see-all,.web-cta,.to-top,.socials a,.cta-mail a,.nav .logo,.nav .back,.switch a,footer a,.nav-link';
      doc.querySelectorAll(MAG).forEach(function (el) {
        var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, k = el.classList.contains('nav-link') ? .18 : .32;
        function run() {
          cx += (tx - cx) * .2; cy += (ty - cy) * .2;
          el.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
          if (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05) raf = requestAnimationFrame(run);
          else { raf = 0; if (!tx && !ty) el.style.translate = ''; }
        }
        function go() { if (!raf) raf = requestAnimationFrame(run); }
        el.addEventListener('mousemove', function (e) {
          var r = el.getBoundingClientRect();
          tx = (e.clientX - (r.left + r.width / 2)) * k;
          ty = (e.clientY - (r.top + r.height / 2)) * k * 1.2;
          go();
        });
        el.addEventListener('mouseleave', function () { tx = 0; ty = 0; go(); });
      });
    } catch (e) {}

    /* ---------- 8. Thẻ dự án nghiêng 3D + ánh sáng theo chuột (trang danh mục) ---------- */
    try {
      doc.querySelectorAll('.grid .card').forEach(function (card) {
        card.classList.add('fx-tilt');
        card.addEventListener('mousemove', function (e) {
          var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          card.style.setProperty('--fx-x', (px * 100) + '%'); card.style.setProperty('--fx-y', (py * 100) + '%');
          card.style.transform = 'perspective(900px) translateY(-6px) rotateX(' + ((.5 - py) * 7).toFixed(2) + 'deg) rotateY(' + ((px - .5) * 9).toFixed(2) + 'deg)';
          card.style.boxShadow = ((.5 - px) * 30).toFixed(1) + 'px ' + (24 + (.5 - py) * 20).toFixed(1) + 'px 60px rgba(0,0,0,.45)';
        });
        card.addEventListener('mouseleave', function () { card.style.transform = ''; card.style.boxShadow = ''; });
      });
    } catch (e) {}

    /* ---------- 9. Chữ tiêu đề lớn: từng ký tự nảy lên theo chuột ---------- */
    try {
      var split = function (node) {
        [].slice.call(node.childNodes).forEach(function (ch) {
          if (ch.nodeType === 3) {
            var frag = doc.createDocumentFragment();
            ch.textContent.split(/(\s+)/).forEach(function (tok) {
              if (!tok) return;
              if (/^\s+$/.test(tok)) { frag.appendChild(doc.createTextNode(tok)); return; }
              var w = doc.createElement('span'); w.className = 'fx-word'; w.setAttribute('aria-hidden', 'true');
              Array.from(tok).forEach(function (c) { var s = doc.createElement('span'); s.className = 'fx-ch'; s.textContent = c; w.appendChild(s); });
              frag.appendChild(w);
            });
            node.replaceChild(frag, ch);
          } else if (ch.nodeType === 1 && !/^(SCRIPT|STYLE|SVG)$/i.test(ch.tagName)) split(ch);
        });
      };
      doc.querySelectorAll('.hero-title, .hero h1').forEach(function (h) {
        h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
        split(h);
        h.addEventListener('mouseover', function (e) {
          var c = e.target.closest('.fx-ch'); if (!c) return;
          var prev = c.previousElementSibling, next = c.nextElementSibling;
          c.classList.add('up');
          [prev, next].forEach(function (n) { if (n && n.classList.contains('fx-ch')) { n.classList.add('up2'); setTimeout(function () { n.classList.remove('up2'); }, 260); } });
          setTimeout(function () { c.classList.remove('up'); }, 360);
        });
      });
    } catch (e) {}
  });
})();
