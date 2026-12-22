// ==UserScript==
// @name         MAGA (Make ngA Great Again)
// @namespace    https://bbs.nga.cn/
// @version      0.5
// @author       HandWarmer
// @icon         http://bbs.nga.cn/favicon.ico
// @include      /^https?://(bbs\.ngacn\.cc|nga\.178\.com|bbs\.nga\.cn)/.+/
// @match        *://ngabbs.com/*
// @match        *://g.nga.cn/*
// @match        *://nga.178.com/*
// @match        *://ngacn.cc/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/nga.user.js
// @downloadURL  https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/nga.user.js
// ==/UserScript==

(function () {
    'use strict';

    // 广告图都带一个 admark.png 角标，点击和加载都走 ngaAds；用这两个特征找广告
    const AD_IMG = 'img[src*="admark.png"], img[onclick*="ngaAds"], img[onload*="ngaAds"]';

    // 先用 CSS 隐藏，避免广告闪一下再消失（:has 需要较新的浏览器）
    const style = document.createElement('style');
    // 广告的结构都是「外框 > a > img」：帖子右侧是 td 外框，页面顶部横幅和侧栏是 div 外框。
    // 只匹配直接包着广告链接的那一层，否则外层布局用的 td/div 也会 :has 到广告图，整块内容都被隐藏
    style.textContent = AD_IMG.split(', ')
        .flatMap((sel) => [`td:has(> a > ${sel})`, `div:has(> a > ${sel})`])
        .join(', ') + ' { display: none !important; }';
    document.documentElement.appendChild(style);

    const removeAds = (root) => {
        root.querySelectorAll(AD_IMG).forEach((img) => {
            // 删掉直接包着广告链接的外框，不要用 closest('td')：顶部横幅外面那层 td 是整个页面的布局
            const container = img.closest('a')?.parentElement;
            if (container && container !== document.body) container.remove();
        });
    };

    // 广告是页面脚本加载完之后才插进来的，所以要持续监听 DOM 变化
    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
            m.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) removeAds(node.parentNode || node);
            });
        }
    });

    const start = () => {
        removeAds(document);
        observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
})();
