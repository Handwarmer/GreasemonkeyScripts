// ==UserScript==
// @name         知乎摸鱼模式 (Zhihu Plain)
// @namespace    https://www.zhihu.com/
// @version      0.12
// @description  把知乎改成朴素的白底黑字：去掉广告、侧栏、头像、颜色和阴影，图片默认隐藏（点 [图片] 再显示）。顶部导航栏永久隐藏。按 R 开关，按 E 展开/收起全部图片。
// @match        https://www.zhihu.com/*
// @match        https://zhuanlan.zhihu.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/zhihu.user.js
// @downloadURL  https://raw.githubusercontent.com/Handwarmer/GreasemonkeyScripts/master/zhihu.user.js
// ==/UserScript==

(function () {
    'use strict';

    const ON_CLASS = 'zp-on';
    const OPEN_ATTR = 'data-zp-open';
    const STORE_KEY = 'zhihu-plain-off';
    const FAKE_TITLE = 'Untitled';
    const BLANK_ICON = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    // 字号（px）：正文、回答标题、[图片]/[收起] 这类小字。嫌大嫌小改这三个数就行
    const FONT_SIZE = 15;
    const TITLE_FONT_SIZE = 16;
    const SMALL_FONT_SIZE = 13;

    // 默认开启；按 R 关掉后会记住，下次打开还是关着
    const root = document.documentElement;
    if (localStorage.getItem(STORE_KEY) !== '1') root.classList.add(ON_CLASS);
    const isOn = () => root.classList.contains(ON_CLASS);

    // 可以点开的图片外框：回答正文的 figure（只取最里层，知乎有时会套两层 figure），评论区的 .comment_img
    const BOXES = ['figure:has(img):not(:has(figure))', '.comment_img'];
    const BOX_SELECTOR = 'figure, .comment_img';

    // 所有样式都挂在 html.zp-on 下面，关掉开关就整体失效
    const css = `
html.zp-on, html.zp-on body {
    background: #fff !important;
}
html.zp-on body, html.zp-on button, html.zp-on input, html.zp-on textarea {
    font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif !important;
    font-size: ${FONT_SIZE}px !important;
}
html.zp-on * {
    color: #333 !important;
    box-shadow: none !important;
    text-shadow: none !important;
    border-radius: 0 !important;
}
/* 动画不能直接 none：知乎的看大图弹层要等动画结束事件才会关闭，none 了事件不触发，页面会卡死在黑色背景上。
   改成 1ms 一闪而过，看不到动画，结束事件照样触发 */
html.zp-on *, html.zp-on *::before, html.zp-on *::after {
    animation-duration: 1ms !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    transition-delay: 0s !important;
}
/* 看大图时（html.zp-viewing）保留背景图，大图查看器可能用它显示图片 */
html.zp-on:not(.zp-viewing) * {
    background-image: none !important;
}
html.zp-on svg, html.zp-on svg * {
    fill: #999 !important;
    color: #999 !important;
}

/* 卡片、头部、按钮：白底 + 细灰线，去掉蓝色按钮底色 */
html.zp-on .AppHeader, html.zp-on .Card, html.zp-on .TopstoryItem,
html.zp-on .ContentItem, html.zp-on .Topstory-mainColumnCard {
    background: #fff !important;
}
html.zp-on .TopstoryItem, html.zp-on .List-item {
    border-bottom: 1px solid #e5e5e5 !important;
    padding: 8px 12px !important;
    margin: 0 !important;
}
html.zp-on .Button, html.zp-on .VoteButton {
    background: transparent !important;
    border: none !important;
    color: #888 !important;
}
html.zp-on .ContentItem-title, html.zp-on .ContentItem-title a,
html.zp-on .QuestionHeader-title {
    font-size: ${TITLE_FONT_SIZE}px !important;
    font-weight: normal !important;
    color: #222 !important;
}
html.zp-on .RichText, html.zp-on .RichText * {
    font-size: ${FONT_SIZE}px !important;
    line-height: 1.7 !important;
}
html.zp-on a:hover {
    text-decoration: underline !important;
}

/* 去掉：logo、头像、广告、右侧栏、悬浮按钮、视频、
   首页的发想法框（含"发想法"按钮和"提问题/写回答"那一排）、顶部当前标签下面的蓝色指示线 */
html.zp-on .AppHeader a[aria-label="知乎"],
html.zp-on .Avatar, html.zp-on .AuthorInfo-avatarWrapper, html.zp-on .AppHeader-profileAvatar,
html.zp-on .Pc-feedAd, html.zp-on .Pc-feedAd-container, html.zp-on .TopstoryItem--advertCard,
html.zp-on .AdvertImg, html.zp-on .Pc-card, html.zp-on .Banner-image, html.zp-on .Pc-word,
html.zp-on [class*="PcTopFeedBanner"],
html.zp-on [data-za-detail-view-path-module="RightSideBar"],
html.zp-on .GlobalSideBar, html.zp-on .Question-sideColumn, html.zp-on .ContentLayout-sideColumn,
html.zp-on .CornerButtons, html.zp-on .CornerAnimayedFlex,
html.zp-on .RichContent-cover,
html.zp-on .WriteArea,
html.zp-on .AppHeader nav a > div > div,
html.zp-on video, html.zp-on .RichText-video, html.zp-on .VideoAnswerPlayer, html.zp-on .ZVideoItem-video,
html.zp-on .ModalLoading-content, html.zp-on .CircleLoadingBar {
    display: none !important;
}

/* 顶部导航栏（logo、关注/推荐/热榜、搜索框、消息）整个去掉，连同外面包着它的 sticky 容器 */
html.zp-on header.AppHeader,
html.zp-on div:has(> header.AppHeader),
html.zp-on div:has(> header.AppHeader) + div:empty {   /* 给顶栏留位置的空白占位块 */
    display: none !important;
}

/* 侧栏去掉后，让正文那一栏占满 */
html.zp-on .Topstory-container, html.zp-on .Question-main, html.zp-on .ContentLayout {
    width: auto !important;
    max-width: 1100px !important;
}
html.zp-on .Topstory-mainColumn, html.zp-on .Question-mainColumn, html.zp-on .ContentLayout-mainColumn {
    width: 100% !important;
    max-width: none !important;
}

/* 图片：默认全部隐藏（图标、头像、封面也算），公式图片照常显示 */
html.zp-on:not(.zp-viewing) img:not(.ztext-math):not([data-eeimg]) {
    display: none !important;
}
/* 可以点开的图片外框：回答正文里是 figure，评论区里是 .comment_img。
   不往知乎的 DOM 里插任何节点（知乎是 React 渲染的，插节点会跟它打架），
   [图片] 和 [收起] 都用外框的伪元素画出来，点击在 document 上统一处理 */
${BOXES.map((b) => `html.zp-on ${b}`).join(', ')} {
    position: relative !important;
    width: auto !important;
    height: auto !important;
    margin: 4px 0 !important;
    cursor: pointer;
}
${BOXES.map((b) => `html.zp-on ${b}:not([${OPEN_ATTR}])::before`).join(', ')} {
    content: "[图片]";
    color: #999 !important;
    font-size: ${SMALL_FONT_SIZE}px !important;
}
${BOXES.map((b) => `html.zp-on ${b}[${OPEN_ATTR}]`).join(', ')} {
    display: table !important;      /* 收缩到图片宽度，[收起] 才能贴在图片左上角 */
    max-width: 100% !important;
    cursor: default;
}
html.zp-on figure[${OPEN_ATTR}] {
    margin: 4px auto !important;    /* 正文图片居中；评论图片保持靠左 */
}
/* 选择器带上和隐藏规则一样的 :not(...)，优先级才比它高 */
${BOXES.map((b) => `html.zp-on ${b}[${OPEN_ATTR}] img:not(.ztext-math):not([data-eeimg])`).join(', ')} {
    display: block !important;
    opacity: 1 !important;
    visibility: visible !important;
    max-width: 100% !important;
    height: auto !important;
}
html.zp-on figure[${OPEN_ATTR}] noscript { display: none !important; }
${BOXES.map((b) => `html.zp-on ${b}[${OPEN_ATTR}]::after`).join(', ')} {
    content: "收起";
    position: absolute;
    top: 4px;
    left: 4px;
    z-index: 10;
    padding: 0 6px;
    background: rgba(255, 255, 255, 0.9) !important;
    border: 1px solid #ccc;
    color: #666 !important;
    font-size: ${SMALL_FONT_SIZE}px !important;
    line-height: 20px !important;
    cursor: pointer;
}
`;

    const style = document.createElement('style');
    style.textContent = css;
    root.appendChild(style);

    // ---- 图片展开 / 收起 ----

    // 知乎懒加载的图片真实地址在 data-actualsrc / data-original 里
    const imgKey = (img) => img.dataset.original || img.dataset.actualsrc || img.getAttribute('src');
    // 知乎重新渲染时可能换掉整个外框，记住哪些图片点开过，新元素出来时保持展开
    const openKeys = new Set();
    const imgOf = (box) => box.querySelector('img');
    // 点到的元素所在的图片外框；figure 只认最里层那个
    const boxOf = (el) => {
        const box = el.closest(BOX_SELECTOR);
        if (!box || !imgOf(box)) return null;
        if (box.tagName === 'FIGURE' && box.querySelector('figure')) return null;
        return box;
    };

    const open = (box) => {
        const img = imgOf(box);
        if (!img) return;
        const real = img.dataset.actualsrc || img.dataset.original;
        if (real && (img.getAttribute('src') || '').startsWith('data:')) img.src = real;
        box.setAttribute(OPEN_ATTR, '');
        openKeys.add(imgKey(img));
    };
    const close = (box) => {
        box.removeAttribute(OPEN_ATTR);
        const img = imgOf(box);
        if (img) openKeys.delete(imgKey(img));
    };

    // 点在 [收起] 上：外框左上角 60x30 的区域（伪元素的点击会落到外框本身上）
    const onCollapseButton = (box, e) => {
        const r = box.getBoundingClientRect();
        return e.clientX < r.left + 60 && e.clientY < r.top + 30;
    };

    document.addEventListener('click', (e) => {
        if (!isOn() || !(e.target instanceof Element)) return;
        const box = boxOf(e.target);
        if (!box) return;
        if (!box.hasAttribute(OPEN_ATTR)) {
            e.preventDefault();
            e.stopPropagation();
            open(box);
        } else if (e.target === box && onCollapseButton(box, e)) {
            e.preventDefault();
            e.stopPropagation();
            close(box);
        }
        else {
            // 已展开时点图片本身：交给知乎打开大图，期间暂停隐藏图片，否则大图也被藏掉
            startViewing();
        }
    }, true);

    // ---- 看大图：知乎的大图弹层是另外渲染的，里面的图片不在外框里，会被"隐藏全部图片"的规则藏掉。
    // 点开大图时给 html 加 zp-viewing 暂停隐藏，弹层（新出现的 position: fixed 元素）消失后再去掉 ----

    const VIEWING_CLASS = 'zp-viewing';
    let viewStart = 0;
    let viewTimer = null;
    const overlays = new Set();
    const stopViewing = () => {
        root.classList.remove(VIEWING_CLASS);
        clearInterval(viewTimer);
        viewTimer = null;
        overlays.clear();
    };
    const startViewing = () => {
        root.classList.add(VIEWING_CLASS);
        viewStart = Date.now();
        overlays.clear();
        clearInterval(viewTimer);
        viewTimer = setInterval(() => {
            const elapsed = Date.now() - viewStart;
            const alive = [...overlays].some((el) => el.isConnected);
            // 3 秒内没出现弹层（这张图不能放大），或者弹层已经关掉了
            if ((overlays.size === 0 && elapsed > 3000) || (overlays.size > 0 && !alive)) stopViewing();
        }, 300);
    };
    const trackOverlay = (node) => {
        if (!root.classList.contains(VIEWING_CLASS) || Date.now() - viewStart > 3000) return;
        const els = [node, ...node.querySelectorAll(':scope > *, :scope > * > *')];
        if (els.some((el) => getComputedStyle(el).position === 'fixed')) overlays.add(node);
    };

    // 只在新加进来的节点里找之前点开过的图片，把展开状态补回去；只改属性，不插节点
    const restoreOpen = (node) => {
        if (openKeys.size === 0) return;
        const imgs = node.tagName === 'IMG' ? [node] : node.querySelectorAll('figure img, .comment_img img');
        imgs.forEach((img) => {
            const box = boxOf(img);
            if (box && !box.hasAttribute(OPEN_ATTR) && openKeys.has(imgKey(img))) open(box);
        });
    };

    // ---- 伪装标签页：标题改成 Untitled，图标换成空白 ----

    let realTitle = document.title;
    const disguise = () => {
        if (!isOn()) return;
        if (document.title !== FAKE_TITLE) {
            realTitle = document.title;
            document.title = FAKE_TITLE;
        }
        document.querySelectorAll('link[rel~="icon"]').forEach((link) => {
            if (link.getAttribute('href') === BLANK_ICON) return;
            link.dataset.zpHref = link.getAttribute('href');
            link.setAttribute('href', BLANK_ICON);
        });
    };
    const undisguise = () => {
        document.title = realTitle;
        document.querySelectorAll('link[data-zp-href]').forEach((link) => {
            link.setAttribute('href', link.dataset.zpHref);
            delete link.dataset.zpHref;
        });
    };

    // 标题和图标只在 head 里变，单独盯 head，开销小
    const headObserver = new MutationObserver(disguise);
    const bodyObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
            m.addedNodes.forEach((node) => {
                if (node.nodeType !== Node.ELEMENT_NODE) return;
                restoreOpen(node);
                trackOverlay(node);
            });
        }
    });

    const start = () => {
        disguise();
        headObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
        bodyObserver.observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);

    // ---- E：展开 / 收起全部图片 ----

    const allBoxes = () => [...document.querySelectorAll(BOX_SELECTOR)].filter((b) => boxOf(b) === b);
    // 关掉知乎的大图弹层：先发 Esc，没关掉的话再点一下弹层背景
    const closeViewer = () => {
        const target = document.activeElement || document.body;
        const esc = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true };
        target.dispatchEvent(new KeyboardEvent('keydown', esc));
        target.dispatchEvent(new KeyboardEvent('keyup', esc));
        setTimeout(() => {
            overlays.forEach((node) => {
                if (!node.isConnected) return;
                const fixed = [node, ...node.querySelectorAll(':scope > *, :scope > * > *')]
                    .find((el) => getComputedStyle(el).position === 'fixed');
                (fixed || node).click();
            });
        }, 150);
    };
    const toggleAllImages = () => {
        const opened = allBoxes().filter((b) => b.hasAttribute(OPEN_ATTR));
        const viewing = root.classList.contains(VIEWING_CLASS);
        if (opened.length || viewing) {
            if (viewing) closeViewer();
            opened.forEach(close);
            openKeys.clear();
        } else {
            allBoxes().forEach(open);
        }
    };

    // ---- 快捷键：R 开关摸鱼模式，E 展开/收起全部图片（在输入框里打字时不触发） ----

    const isTyping = (el) => el instanceof Element
        && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

    window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyR' && e.code !== 'KeyE') return;
        if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
        if (isTyping(e.target) || isTyping(document.activeElement)) return;
        if (e.code === 'KeyE' && !isOn()) return; // 原版知乎下不拦 E
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'KeyR') {
            const on = root.classList.toggle(ON_CLASS);
            localStorage.setItem(STORE_KEY, on ? '0' : '1');
            if (on) disguise();
            else undisguise();
        } else {
            toggleAllImages();
        }
    }, true);
})();
