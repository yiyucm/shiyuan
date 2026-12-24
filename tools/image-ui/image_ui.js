(function () {
  var box = document.getElementById('rpimg');
  if (!box) box = document.getElementById('rpwrap') || document.body;
  if (!box) return;

  /* ---- 图片加载：原生 src；前 8 张 eager，其余 loading=lazy ---- */
  function allImgs() { return Array.prototype.slice.call(box.querySelectorAll('img')); }
  function isLoaded(im) { return im.__rpLoaded === 1 || (im.complete && im.naturalWidth > 0); }
  function isFailed(im) {
    if (im.__rpFailed === 1) return true;
    if (im.__rpLoaded === 1) return false;
    return !!(im.complete && im.naturalWidth === 0 && im.getAttribute('src'));
  }
  function isPending(im) { return !isLoaded(im) && !isFailed(im); }
  function retryImg(im) {
    im.__rpLoaded = 0;
    im.__rpFailed = 0;
    var u = im.getAttribute('src') || im.src;
    if (u) { im.src = ''; im.src = u; }
    refreshHud();
  }

  /* ---- 放大层 ---- */
  var zoom = document.getElementById('rpzoom');
  if (!zoom) {
    zoom = document.createElement('div');
    zoom.id = 'rpzoom';
    zoom.innerHTML = '<div id="rpzoomtitle"></div><img id="rpzoomimg" alt="">';
    document.documentElement.appendChild(zoom);
  }
  var img = document.getElementById('rpzoomimg');
  var zoomTitle = document.getElementById('rpzoomtitle');
  var cur = 0, scale = 1, tx = 0, ty = 0, startDist = 0, startScale = 1;
  var pinch = false, moved = false, sx = 0, sy = 0, lx = 0, ly = 0;
  var lastTouchEnd = 0, oldOverflow = '';
  var lastTap = 0, lastTapX = 0, lastTapY = 0, tapTimer = null, dragDx = 0, dragDy = 0;
  function list() { return allImgs(); }
  function srcOf(el) { return el.currentSrc || el.src || ''; }
  function setZoomTitle() {
    if (!zoomTitle) return;
    var a = list();
    zoomTitle.textContent = a.length ? ((cur + 1) + ' / ' + a.length) : '';
  }
  function clearTap() {
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    lastTap = 0;
  }
  function apply(anim) {
    img.style.transition = anim ? 'transform .18s ease-out' : 'none';
    img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
  }
  function reset(anim) {
    scale = 1; tx = 0; ty = 0; moved = false; pinch = false; dragDx = 0; dragDy = 0;
    img.style.opacity = '1';
    apply(anim);
  }
  function open(el) {
    var a = list(), i = a.indexOf(el);
    if (i < 0) return;
    cur = i;
    clearTap();
    img.src = srcOf(el);
    lastTouchEnd = 0;
    reset(false);
    zoom.classList.add('on');
    setZoomTitle();
    try { oldOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; } catch (e) {}
  }
  function close() {
    clearTap();
    zoom.classList.remove('on');
    try { document.body.style.overflow = oldOverflow; } catch (e) {}
    reset(false);
  }
  function show(i) {
    var a = list();
    if (!a.length) return;
    if (i < 0) i = 0;
    if (i >= a.length) i = a.length - 1;
    cur = i;
    clearTap();
    img.src = srcOf(a[cur]);
    reset(true);
    setZoomTitle();
  }
  function slideSwitch(dir) {
    var a = list();
    if (!a.length) return;
    if ((dir < 0 && cur <= 0) || (dir > 0 && cur >= a.length - 1)) {
      reset(true);
      return;
    }
    var w = window.innerWidth || document.documentElement.clientWidth || 400;
    img.style.transition = 'none';
    img.style.transform = 'translate(' + (dir > 0 ? w * 0.28 : -w * 0.28) + 'px,0) scale(1)';
    show(cur + dir);
  }
  function toggleZoom() {
    if (scale > 1) reset(true);
    else { scale = 2; tx = 0; ty = 0; apply(true); }
  }
  function tapAt(x, y) {
    var now = Date.now();
    if (lastTap && now - lastTap < 300 && Math.abs(x - lastTapX) < 40 && Math.abs(y - lastTapY) < 40) {
      clearTap();
      toggleZoom();
      return;
    }
    lastTap = now; lastTapX = x; lastTapY = y;
    if (tapTimer) clearTimeout(tapTimer);
    tapTimer = setTimeout(function () {
      tapTimer = null; lastTap = 0;
      close();
    }, 260);
  }
  function dist(ts) {
    var a = ts[0], b = ts[1];
    var dx = a.clientX - b.clientX, dy = a.clientY - b.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }
  box.addEventListener('click', function (e) {
    var t = e.target;
    if (t && String(t.tagName || '').toUpperCase() === 'IMG') open(t);
  }, true);
  zoom.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      pinch = true; moved = true; startDist = dist(e.touches); startScale = scale;
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
      lastTap = 0;
      img.style.transition = 'none';
      if (e.cancelable) e.preventDefault();
    } else if (e.touches.length === 1) {
      pinch = false; moved = false; dragDx = 0; dragDy = 0;
      sx = lx = e.touches[0].clientX; sy = ly = e.touches[0].clientY;
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    }
  }, { passive: false });
  zoom.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2) {
      pinch = true; moved = true;
      var d = dist(e.touches);
      if (startDist > 0) {
        scale = Math.max(1, Math.min(5, startScale * d / startDist));
        if (scale <= 1.01) { tx = 0; ty = 0; }
        apply(false);
      }
      if (e.cancelable) e.preventDefault();
    } else if (e.touches.length === 1) {
      var t = e.touches[0];
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
      dragDx = dx; dragDy = dy;
      if (scale > 1) {
        tx += t.clientX - lx; ty += t.clientY - ly;
        apply(false);
      } else if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 2) {
        var w = window.innerWidth || document.documentElement.clientWidth || 400;
        img.style.transition = 'none';
        img.style.transform = 'translate(' + dx + 'px,0) scale(1)';
      }
      lx = t.clientX; ly = t.clientY;
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });
  zoom.addEventListener('touchend', function (e) {
    lastTouchEnd = Date.now();
    if (pinch) {
      if (!e.touches.length) { pinch = false; moved = false; }
      return;
    }
    if (e.touches.length > 0) return;
    if (moved) {
      var dx = dragDx, dy = dragDy;
      if (scale <= 1.01 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        slideSwitch(dx < 0 ? 1 : -1);
      } else if (scale <= 1.01) {
        reset(true);
      }
      lastTap = 0;
      moved = false;
      return;
    }
    var t = e.changedTouches && e.changedTouches[0];
    if (t) tapAt(t.clientX, t.clientY);
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  zoom.addEventListener('touchcancel', function () { pinch = false; moved = false; lastTap = 0; });
  zoom.addEventListener('click', function (e) {
    if (Date.now() - lastTouchEnd < 700) return;
    if (e.target === img || e.target === zoom) tapAt(e.clientX, e.clientY);
  });

  /* ---- 功能球 / HUD ---- */
  var hudWrap = document.createElement('div');
  hudWrap.id = 'rp-ball-wrap';
  var hudBall = document.createElement('div');
  hudBall.id = 'rp-ball';
  hudBall.title = '单击菜单，双击回到顶部';
  hudBall.innerHTML = '<span class="rp-arrow">↑</span><span class="rp-spin"></span>';
  var hudPanel = document.createElement('div');
  hudPanel.id = 'rp-panel';
  var hudStat = document.createElement('div');
  hudStat.id = 'rp-stat';
  var hudMissBtn = document.createElement('div');
  hudMissBtn.id = 'rp-miss-btn';
  hudMissBtn.className = 'rp-row';
  hudMissBtn.textContent = '只看未加载/失败';
  var hudPause = document.createElement('div');
  hudPause.id = 'rp-pause';
  hudPause.className = 'rp-row';
  hudPause.textContent = '暂停翻页';
  var hudBottom = document.createElement('div');
  hudBottom.id = 'rp-bottom';
  hudBottom.className = 'rp-row';
  hudBottom.textContent = '翻到最底层';
  var hudDetail = document.createElement('div');
  hudDetail.id = 'rp-detail';
  hudPanel.appendChild(hudStat);
  hudPanel.appendChild(hudMissBtn);
  hudPanel.appendChild(hudPause);
  hudPanel.appendChild(hudBottom);
  hudPanel.appendChild(hudDetail);
  hudWrap.appendChild(hudPanel);
  hudWrap.appendChild(hudBall);
  document.documentElement.appendChild(hudWrap);
  var hudMiss = document.createElement('div');
  hudMiss.id = 'rp-miss';
  hudMiss.innerHTML = '<div class="rp-miss-head"><span>未加载/失败图片</span><span id="rp-miss-close">✕</span></div><div id="rp-miss-list"></div>';
  document.documentElement.appendChild(hudMiss);
  var hudMissList = document.getElementById('rp-miss-list');
  var hudTotal = 0, hudLoaded = 0, hudPages = 0, hudTotalPages = 0, hudPending = 0, hudFailed = 0;
  function hudMissImgs() {
    var all = allImgs(), out = [];
    for (var i = 0; i < all.length; i++) {
      var im = all[i];
      if (isPending(im) || isFailed(im)) out.push({ im: im, failed: isFailed(im) });
    }
    return out;
  }
  function refreshHud() {
    var all = allImgs(), i;
    hudTotal = all.length;
    hudPending = 0;
    hudFailed = 0;
    for (i = 0; i < all.length; i++) {
      var im = all[i];
      if (!im.__rpHud) {
        im.__rpHud = 1;
        im.addEventListener('load', hudImgDone);
        im.addEventListener('error', hudImgFail);
      }
      if (isPending(im)) hudPending++;
      else if (isFailed(im)) hudFailed++;
    }
    hudLoaded = hudTotal - hudPending - hudFailed;
    if (hudLoaded < 0) hudLoaded = 0;
    var marks = box.querySelectorAll('.rp-page');
    hudPages = marks.length || (hudTotal ? 1 : 0);
    var nextEl = document.getElementById('rpnext');
    hudTotalPages = nextEl ? (parseInt(nextEl.getAttribute('data-pages'), 10) || 0) : 0;
    hudStat.textContent = hudLoaded + '/' + hudTotal + '图·' + (hudTotalPages ? hudPages + '/' + hudTotalPages : hudPages) + '页';
    if (hudPending > 0) hudBall.classList.add('loading');
    else hudBall.classList.remove('loading');
    if (hudPanel.classList.contains('expanded')) renderHudDetail();
    if (hudMiss.classList.contains('on')) renderHudMiss();
    showEndIfDone();
  }
  function showEndIfDone() {
    if (document.getElementById('rp-end') || document.getElementById('rpnext')) return;
    if (!hudTotal || hudPending || hudFailed) return;
    var w = document.getElementById('rpwrap') || box;
    if (!w) return;
    var d = document.createElement('div');
    d.id = 'rp-end';
    d.className = 'rp-end';
    d.textContent = '全部加载完毕';
    w.appendChild(d);
  }
  var hudScheduled = false;
  function scheduleHud() {
    if (hudScheduled) return;
    hudScheduled = true;
    var run = function () { hudScheduled = false; refreshHud(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 50);
  }
  function hudImgDone() { this.__rpLoaded = 1; this.__rpFailed = 0; scheduleHud(); }
  function hudImgFail() { this.__rpFailed = 1; this.__rpLoaded = 0; scheduleHud(); }
  function renderHudDetail() {
    var html = '<div>已加载: ' + hudLoaded + ' 张</div>'
      + '<div>总图片: ' + hudTotal + ' 张</div>'
      + '<div>页数: ' + hudPages + (hudTotalPages ? ' / ' + hudTotalPages : '') + ' 页</div>'
      + '<div>未加载: ' + hudPending + ' 张</div>'
      + '<div>失败: ' + hudFailed + ' 张</div>';
    var marks = box.querySelectorAll('.rp-page');
    if (marks.length) {
      html += '<div class="rp-sep"></div>';
      for (var i = 0; i < marks.length; i++) {
        var p = parseInt(marks[i].getAttribute('data-rp-page'), 10) || (i + 1);
        var arr = box.querySelectorAll('img[data-rp-page="' + p + '"]');
        var ld = 0, fa = 0;
        for (var j = 0; j < arr.length; j++) {
          if (isPending(arr[j])) continue;
          if (isFailed(arr[j])) fa++;
          else ld++;
        }
        html += '<div>第 ' + p + ' 页 ' + ld + '/' + arr.length + (fa ? ' 失败' + fa : '') + '</div>';
      }
    }
    hudDetail.innerHTML = html;
  }
  function escHud(s) {
    var A = String.fromCharCode(38);
    return String(s == null ? '' : s).replace(/&/g, A + 'amp;').replace(/</g, A + 'lt;').replace(/>/g, A + 'gt;').replace(/"/g, A + 'quot;');
  }
  function renderHudMiss() {
    var items = hudMissImgs(), html = '';
    if (!items.length) html = '<div class="rp-miss-item">没有未加载或失败的图片</div>';
    var allImgsRef = allImgs();
    for (var i = 0; i < items.length; i++) {
      var im = items[i].im;
      var label = items[i].failed ? '加载失败' : '加载中';
      html += '<div class="rp-miss-item" data-hud-i="' + i + '"><div>第 '
        + (allImgsRef.indexOf(im) + 1) + ' 张 · ' + label + '</div><small>'
        + escHud(srcOf(im)) + '</small></div>';
    }
    hudMissList.innerHTML = html;
  }
  function closeHud() {
    hudPanel.classList.remove('on');
    hudPanel.classList.remove('expanded');
    hudMiss.classList.remove('on');
  }
  function toggleHud() {
    if (hudPanel.classList.contains('on')) closeHud();
    else { hudPanel.classList.add('on'); refreshHud(); }
  }
  function topHud() {
    try { window.scrollTo(0, 0); } catch (e) {}
    try {
      document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    } catch (e) {}
    var p = box;
    while (p && p !== document.body) {
      if (p.scrollTop) { try { p.scrollTop = 0; } catch (e) {} }
      p = p.parentElement;
    }
  }
  hudStat.addEventListener('click', function (e) {
    e.stopPropagation();
    if (hudPanel.classList.contains('expanded')) hudPanel.classList.remove('expanded');
    else { hudPanel.classList.add('expanded'); renderHudDetail(); }
  });
  hudBottom.addEventListener('click', function (e) {
    e.stopPropagation();
    closeHud();
    var h = Math.max(document.documentElement.scrollHeight || 0, document.body ? document.body.scrollHeight || 0 : 0);
    try { window.scrollTo({ top: h, behavior: 'smooth' }); }
    catch (e2) { try { window.scrollTo(0, h); } catch (e3) {} }
  });
  hudMissBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    hudPanel.classList.remove('on');
    hudMiss.classList.add('on');
    renderHudMiss();
  });
  document.getElementById('rp-miss-close').addEventListener('click', function () { hudMiss.classList.remove('on'); });
  hudMissList.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== hudMissList && !(t.getAttribute && t.getAttribute('data-hud-i') != null)) t = t.parentNode;
    if (!t || t === hudMissList) return;
    var idx = parseInt(t.getAttribute('data-hud-i'), 10);
    var items = hudMissImgs(), item = items[idx];
    if (!item) return;
    hudMiss.classList.remove('on');
    if (item.failed) { retryImg(item.im); }
    else {
      try { item.im.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) { try { item.im.scrollIntoView(); } catch (e3) {} }
    }
  });
  if (window.__rpPager) {
    hudPause.textContent = window.__rpPause ? '继续翻页' : '暂停翻页';
    hudPause.addEventListener('click', function (e) {
      e.stopPropagation();
      window.__rpPause = !window.__rpPause;
      hudPause.textContent = window.__rpPause ? '继续翻页' : '暂停翻页';
      if (!window.__rpPause) {
        if (window.__rpPager && window.__rpPager.resume) { try { window.__rpPager.resume(); } catch (e2) {} }
      }
    });
  } else {
    hudPause.style.display = 'none';
  }
  var hudLast = 0, hudTimer = null;
  hudBall.addEventListener('click', function (e) {
    e.stopPropagation();
    var now = Date.now();
    if (now - hudLast < 300) {
      if (hudTimer) { clearTimeout(hudTimer); hudTimer = null; }
      hudLast = 0;
      closeHud();
      topHud();
      return;
    }
    hudLast = now;
    if (hudTimer) clearTimeout(hudTimer);
    hudTimer = setTimeout(function () {
      hudTimer = null;
      toggleHud();
    }, 320);
  });

  if (window.MutationObserver) {
    new MutationObserver(function () { scheduleHud(); }).observe(box, { childList: true, subtree: true });
  } else {
    setInterval(scheduleHud, 800);
  }
  if (window.__rpHud === false) {
    var bw = document.getElementById('rp-ball-wrap');
    var ms = document.getElementById('rp-miss');
    if (bw) bw.style.display = 'none';
    if (ms) ms.style.display = 'none';
  }
  refreshHud();
})();
