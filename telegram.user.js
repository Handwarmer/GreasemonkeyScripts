// ==UserScript==
// @name         Telegram Web 视频方向键快进快退
// @namespace    https://github.com/Handwarmer/GreasemonkeyScripts
// @version      0.1
// @description  在 Telegram 网页版打开视频时，← / → 改为后退 / 快进 5 秒（Shift 为 30 秒），不再切换到上/下一个媒体
// @match        https://web.telegram.org/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/telegram.user.js
// @downloadURL  https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/telegram.user.js
// ==/UserScript==

(function () {
  'use strict';

  const STEP = 5;
  const BIG_STEP = 30;
  // 媒体查看器容器：/k/ 版本和 /a/ 版本
  const VIEWER_VIDEO = '.media-viewer-whole video, #MediaViewer video, .MediaViewer video';

  function isVisible(v) {
    const r = v.getBoundingClientRect();
    return r.width > 150 && r.height > 100 &&
      r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth &&
      getComputedStyle(v).visibility !== 'hidden';
  }

  function area(v) {
    const r = v.getBoundingClientRect();
    return r.width * r.height;
  }

  function findVideo() {
    let list = [...document.querySelectorAll(VIEWER_VIDEO)].filter(isVisible);
    if (!list.length) {
      // 兜底：占屏幕面积 30% 以上的可见视频（例如全屏播放）
      const min = innerWidth * innerHeight * 0.3;
      list = [...document.querySelectorAll('video')].filter(v => isVisible(v) && area(v) >= min);
    }
    list = list.filter(v => v.readyState > 0 && isFinite(v.duration) && v.duration > 0);
    if (!list.length) return null;
    return list.sort((a, b) => area(b) - area(a))[0];
  }

  function isTyping(e) {
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  }

  let tip, tipTimer;
  function showTip(text, video) {
    if (!tip) {
      tip = document.createElement('div');
      tip.style.cssText = 'position:fixed;z-index:2147483647;padding:6px 12px;border-radius:6px;' +
        'background:rgba(0,0,0,.65);color:#fff;font:14px/1.4 sans-serif;pointer-events:none;' +
        'transform:translate(-50%,-50%);transition:opacity .2s;opacity:0';
      document.body.appendChild(tip);
    }
    const r = video.getBoundingClientRect();
    tip.style.left = (r.left + r.width / 2) + 'px';
    tip.style.top = (r.top + r.height / 2) + 'px';
    tip.textContent = text;
    tip.style.opacity = '1';
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => { tip.style.opacity = '0'; }, 700);
  }

  function fmt(s) {
    s = Math.max(0, Math.floor(s));
    const m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }

  function isArrow(e) {
    return (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
      !e.ctrlKey && !e.altKey && !e.metaKey;
  }

  function onKeydown(e) {
    if (!isArrow(e) || isTyping(e)) return;
    const v = findVideo();
    if (!v) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const step = e.shiftKey ? BIG_STEP : STEP;
    const delta = e.key === 'ArrowRight' ? step : -step;
    v.currentTime = Math.min(Math.max(0, v.currentTime + delta), v.duration - 0.1);
    showTip((delta > 0 ? '+' : '−') + step + 's  ' + fmt(v.currentTime) + ' / ' + fmt(v.duration), v);
  }

  function onKeyup(e) {
    if (!isArrow(e) || isTyping(e) || !findVideo()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  // window 捕获阶段最先执行，抢在 Telegram 自己的切换逻辑之前
  window.addEventListener('keydown', onKeydown, true);
  window.addEventListener('keyup', onKeyup, true);
})();
