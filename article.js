/* =====================================================================
   伏流 — サブページ共通（article.js）
   記事・ニュース・コラボレーター・ニュース一覧のページで使う。
   ページの <main class="ar" data-kind="…"> で動きが変わる：
     article … 記事（カテゴリのタブ／読んだ深さ／シェア／いいね・コメント／ほかの記事）
     news    … ニュース詳細（NEWS のタブ／シェア／ほかのニュース）
     page    … 一覧ページ（ヘッダー・フッターだけ。#collab-grid / #news-all があれば中身も描く）
   <body data-root="../"> はトップまでの相対パス（記事・ニュースは "../"、ルートのページは ""）。
   ===================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const NS = 'http://www.w3.org/2000/svg';
    const ROOT = document.body.dataset.root != null ? document.body.dataset.root : '../';
    const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CATS = { essay: 'エッセイ', critique: '批評', blog: 'ブログ', art: '美術', interview: 'インタビュー', dialogue: '対談', review: '展示レビュー' };
    const CAT_EN = { essay: 'ESSAY', critique: 'CRITIQUE', blog: 'BLOG', art: 'ART', interview: 'INTERVIEW', dialogue: 'DIALOGUE', review: 'REVIEW' };
    const NEWS_CATS = { exhibition: ['展示', 'EXHIBITION'], event: ['イベント', 'EVENT'], media: ['メディア掲載', 'MEDIA'], radio: ['配信', 'RADIO'], info: ['お知らせ', 'INFO'] };
    // 人の名前：日本語の苗字と名前は詰める（「天野 紘寿」→「天野紘寿」）。英字の名前は半角スペース1つのまま
    function fmtName(s) {
        s = String(s == null ? '' : s).replace(/[\s　]+/g, ' ').trim();
        return s.replace(/([\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}ー々]) (?=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}ー々])/gu, '$1');
    }
    // 記事のサムネイルを青とオレンジの2色刷りに。紙（生成り）に青インク（主版）とオレンジインクを重ねて刷ったように見せる。
    // 青が明暗のほとんどを受け持ち、オレンジは影を締め、暖かい色の所に多めに乗る。どちらのインクも細かい粒の有る無しで刷る（リソグラフの網）ので、色面も2色の粒が混ざって見える。
    // tools/submit.html の DUO（保存用の計算）と同じ値
    function duoFilter() {
        if (document.getElementById('fk-duo')) return;
        const d = document.createElement('div');
        d.setAttribute('aria-hidden', 'true');
        d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        d.innerHTML = '<svg width="0" height="0" focusable="false">' + DUO_SVG + '</svg>';
        document.body.appendChild(d);
    }
    const DUO_SVG = '<filter id="fk-duo" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0.244 0.823 0.083 0 -0.07 0.244 0.823 0.083 0 -0.07 0.244 0.823 0.083 0 -0.07 0 0 0 0 1" result="L"/><feComponentTransfer in="L" result="DB"><feFuncR type="table" tableValues="1 0.97 0.92 0.85 0.77 0.68 0.58 0.47 0.35 0.2 0"/><feFuncG type="table" tableValues="1 0.97 0.92 0.85 0.77 0.68 0.58 0.47 0.35 0.2 0"/><feFuncB type="table" tableValues="1 0.97 0.92 0.85 0.77 0.68 0.58 0.47 0.35 0.2 0"/></feComponentTransfer><feComponentTransfer in="L" result="DO"><feFuncR type="table" tableValues="0.7 0.52 0.38 0.3 0.25 0.22 0.2 0.17 0.13 0.07 0"/><feFuncG type="table" tableValues="0.7 0.52 0.38 0.3 0.25 0.22 0.2 0.17 0.13 0.07 0"/><feFuncB type="table" tableValues="0.7 0.52 0.38 0.3 0.25 0.22 0.2 0.17 0.13 0.07 0"/></feComponentTransfer><feColorMatrix in="SourceGraphic" type="matrix" values="1.5 0 -1.5 0 0 1.5 0 -1.5 0 0 1.5 0 -1.5 0 0 0 0 0 0 1" result="W"/><feComposite in="DO" in2="W" operator="arithmetic" k1="0" k2="1" k3="0.45" k4="0" result="DOW"/><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="7" result="T"/><feColorMatrix in="T" type="matrix" values="-1.3 0 0 0 1.15 -1.3 0 0 0 1.15 -1.3 0 0 0 1.15 0 0 0 0 1" result="N1"/><feColorMatrix in="T" type="matrix" values="0 -1.3 0 0 1.15 0 -1.3 0 0 1.15 0 -1.3 0 0 1.15 0 0 0 0 1" result="N2"/><feComposite in="DB" in2="N1" operator="arithmetic" k1="0" k2="2.2" k3="2.2" k4="-1.7000000000000002" result="DB2"/><feComposite in="DOW" in2="N2" operator="arithmetic" k1="0" k2="2.2" k3="2.2" k4="-1.7000000000000002" result="DO2"/><feComponentTransfer in="DB2" result="BL"><feFuncR type="linear" slope="-0.863" intercept="1"/><feFuncG type="linear" slope="-0.643" intercept="1"/><feFuncB type="linear" slope="-0.216" intercept="1"/></feComponentTransfer><feComponentTransfer in="DO2" result="OL"><feFuncR type="linear" slope="-0.055" intercept="1"/><feFuncG type="linear" slope="-0.647" intercept="1"/><feFuncB type="linear" slope="-0.867" intercept="1"/></feComponentTransfer><feBlend in="BL" in2="OL" mode="multiply" result="M"/><feComponentTransfer in="M"><feFuncR type="linear" slope="0.957" intercept="0"/><feFuncG type="linear" slope="0.937" intercept="0"/><feFuncB type="linear" slope="0.902" intercept="0"/></feComponentTransfer></filter>';
    duoFilter();
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
    const pos = (x, y) => `${x != null ? x : 50}% ${y != null ? y : 50}%`;
    const main = $('main.ar');
    if (!main) return;
    const KIND = main.dataset.kind || 'article';
    const ID = location.pathname.replace(/.*\//, '').replace('.html', '') || 'article';
    const getJSON = u => fetch(ROOT + u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => []);
    // ------------------------------------------------------------ 人と作品のつながり（ハッシュタグ・コラボレーターの「関わったコンテンツ」）
    //   記事・企画の collabs（コラボレーターの id）に加えて、著者名・ゲスト名にその人の名前があれば自動でつなぐ
    const squash = s => fmtName(s).replace(/\s+/g, '');
    function namedIn(text, c) { const n = squash(c && c.name); return n.length >= 2 && squash(text).includes(n); }
    function peopleOf(entry, collabs, extraText) {
        const ids = new Set((entry && entry.collabs) || []);
        collabs.forEach(c => { if (namedIn(((entry && entry.author) || '') + ' ' + (extraText || ''), c)) ids.add(c.id); });
        return collabs.filter(c => ids.has(c.id));
    }
    function tagsHTML(people) {
        if (!people.length) return '';
        return `<div class="ar-tags"><span class="ar-tags__k">PEOPLE</span>${people.map(c =>
            `<a href="${ROOT}tokubetsu-kyoryoku.html#c-${encodeURIComponent(c.id)}">#${esc(fmtName(c.name))}</a>`).join('')}</div>`;
    }
    // 配信のエピソードは index.html の radioEpisodes 配列にあるので、そこから読む
    function radioEpisodes() {
        return fetch(ROOT + 'index.html', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(t => {
            const m = t.match(/const radioEpisodes = (\[[\s\S]*?\n\s*\]);/);
            try { return m ? (new Function('return ' + m[1]))() : []; } catch (e) { return []; }
        }).catch(() => []);
    }
    const stripTags = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const spotifyUrl = v => /^https?:\/\//.test(v || '') ? String(v).trim() : (v ? `https://open.spotify.com/episode/${String(v).split('?')[0]}` : '');
    const SERIES = main.dataset.series || '';


    // ------------------------------------------------------------ ヘッダー・メニュー
    const NAV = [['news/', 'NEWS', ''], ['index.html#article', '記事', '−8m'], ['index.html#project', '企画', '−20m'], ['index.html#radio', '配信', '−27m'], ['index.html#people', '人物', '−34m'], ['index.html#bedrock', '古層', '−50m']];
    const ON = KIND === 'news' || main.dataset.on === 'news' ? 'news/' : main.dataset.on === 'people' ? 'index.html#people' : (main.dataset.on === 'project' || SERIES) ? 'index.html#project' : 'index.html#article';
    document.body.insertAdjacentHTML('afterbegin', `
        <header class="hd" id="hd">
            <a class="hd__logo hd__logo--top" href="${ROOT}index.html" aria-label="伏流 ホームへ戻る">HOME</a>
            <nav class="hd__nav" aria-label="サイト内">${NAV.map(([h, n, d]) => `<a href="${ROOT}${h}"${h === ON ? ' class="is-on"' : ''}><b>${n}</b>${d ? `<small>${d}</small>` : ''}</a>`).join('')}</nav>
            <button class="hd__menu" id="menu-open" type="button" aria-expanded="false" aria-controls="menu"><i></i>潜る</button>
        </header>
        <div class="menu" id="menu" aria-hidden="true">
            <div class="menu__top"><img src="${ROOT}fukuryu-logo.png" alt="伏流"><button class="menu__close" id="menu-close" type="button">閉じる</button></div>
            <nav class="menu__col"><a href="${ROOT}index.html">地上<small>GL ±0.0m</small></a>${NAV.map(([h, n, d]) => `<a href="${ROOT}${h}">${n}<small>${d}</small></a>`).join('')}</nav>
        </div>
        ${KIND === 'article' ? `<div class="ar-progress" aria-hidden="true"><i><span id="ar-depth">${SERIES ? '−20.0m' : '−8.0m'}</span></i></div><div class="ar-mprog" aria-hidden="true"></div>` : ''}`);
    const menu = $('#menu'), open = $('#menu-open');
    const setMenu = on => { menu.classList.toggle('is-open', on); menu.setAttribute('aria-hidden', String(!on)); open.setAttribute('aria-expanded', String(on)); document.body.style.overflow = on ? 'hidden' : ''; };
    open.addEventListener('click', () => setMenu(true));
    $('#menu-close').addEventListener('click', () => setMenu(false));

    // ヘッダー下の稜線（右のメニューの下は直線）
    function ridge() {
        const hd = $('#hd'), W = hd.clientWidth, H = hd.offsetHeight, base = H - 1;
        const nav = $('.hd__nav'), btn = $('.hd__menu');
        const right = nav.offsetWidth ? nav : btn;
        const stop = right ? right.getBoundingClientRect().left - 28 : W;
        const r = rng(1859), peaks = [];
        let x = 18 + r() * 40;
        while (x < stop - 50) {
            const w = 70 + r() * 190, h = 6 + r() * 9;
            peaks.push({ c: x + w * 0.5, w, h });
            if (r() < 0.75) peaks.push({ c: x + w * (0.15 + r() * 0.7), w: w * (0.35 + r() * 0.2), h: h * (0.5 + r() * 0.35) });
            x += w * (0.45 + r() * 0.55) + r() * 70;
        }
        const pts = [];
        for (let px = 0; px <= W; px += 3) {
            let h = 0;
            if (px < stop) {
                peaks.forEach(p => { const t = Math.abs(px - p.c) / (p.w / 2); if (t < 1) h = Math.max(h, p.h * Math.pow(1 - t, 1.25)); });
                if (h > 1) h += (r() - 0.5) * 1.8;
                h *= Math.min(1, (stop - px) / 60);
            }
            pts.push([px, base - Math.max(0, h)]);
        }
        pts.push([W, base]);
        let svg = $('.hd__ridge', hd);
        if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'hd__ridge'); svg.innerHTML = '<path/>'; hd.appendChild(svg); }
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        $('path', svg).setAttribute('d', 'M' + pts.map(p => `${p[0]} ${p[1].toFixed(1)}`).join(' L'));
        hd.style.clipPath = `polygon(0 0, ${W}px 0, ${W}px ${H + 1}px, ${pts.slice().reverse().map(p => `${p[0]}px ${(p[1] + 1).toFixed(1)}px`).join(', ')})`;
    }

    // ------------------------------------------------------------ 頭：左に柱状図（カテゴリ or NEWS）、右に題
    const head = $('.ar-head');
    const cat = main.dataset.cat || (KIND === 'news' ? 'info' : 'essay');
    if (head && KIND !== 'page') {
        const inner = $('.ar-head__in', head);
        const date = ($('.ar-meta time', head) || {}).textContent || '';
        if (inner && !$('.ar-badge', inner)) {
            const mainBox = document.createElement('div');
            mainBox.className = 'ar-head__main';
            while (inner.firstChild) mainBox.appendChild(inner.firstChild);
            const isNews = KIND === 'news';
            const nc = NEWS_CATS[cat] || NEWS_CATS.info;
            mainBox.insertAdjacentHTML('afterbegin', isNews
                ? `<p class="ar-crumb"><a href="${ROOT}news/">NEWS</a><span>${esc(nc[0])}</span></p>`
                : SERIES
                ? `<p class="ar-crumb"><a href="${ROOT}projects/${esc(SERIES)}.html" id="ar-series-link">SERIES</a><span>企画層 −20m</span></p>`
                : `<p class="ar-crumb"><a href="${ROOT}index.html#article">ARTICLE</a><span>記事層 −8m</span></p>`);
            inner.insertAdjacentHTML('afterbegin', `
                <div class="ar-badge ${isNews ? 'ar-badge--news' : SERIES ? 'ar-badge--series' : 'cat--' + esc(cat)}" aria-hidden="true">
                    <span class="ar-badge__en">${isNews ? 'NEWS' : SERIES ? 'SERIES' : esc(CAT_EN[cat] || 'ARTICLE')}</span>
                    <span class="ar-badge__jp" id="ar-badge-jp">${esc(isNews ? nc[0] : SERIES ? '連載' : (CATS[cat] || '記事'))}</span>
                    <span class="ar-badge__core"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="cw"></i><i class="c4"></i><i class="c5"></i></span>
                    <time class="ar-badge__date">${esc(date)}</time>
                </div>`);
            inner.appendChild(mainBox);
        }
        const by = $('.ar-by', head);
        if (by && !by.dataset.done) { by.dataset.done = '1'; by.innerHTML = `<span>text</span>${esc(fmtName(by.textContent))}`; }
    }
    if ($('.ar-cover')) main.classList.add('has-cover');
    if (SERIES) main.classList.add('ar--series');
    const oldCredit = $('.ar-body > .ar-credit'), coverFig = $('.ar-cover');
    if (oldCredit && coverFig && !$('.ar-credit', coverFig)) coverFig.appendChild(oldCredit);

    // カバー写真はふわっと
    const cover = $('.ar-cover img');
    if (cover) { const on = () => cover.classList.add('is-in'); if (cover.complete) on(); else { cover.addEventListener('load', on); cover.addEventListener('error', on); } }

    // ------------------------------------------------------------ 本文のあと：シェアと戻る
    const body = $('.ar-body');
    const title = ($('.ar-title') || {}).textContent || document.title;
    if (body && KIND !== 'page') {
        const url = location.href.split('#')[0];
        const back = KIND === 'news' ? `<a class="ar-back" href="${ROOT}news/">ニュース一覧へ →</a>` : SERIES ? `<a class="ar-back" href="${ROOT}projects/${esc(SERIES)}.html">連載の一覧へ →</a>` : `<a class="ar-back" href="${ROOT}index.html#article">記事層に戻る ↑</a>`;
        body.insertAdjacentHTML('beforeend', `
            <div class="ar-after">
                <span class="ar-after__label">SHARE</span>
                <button class="ar-share" type="button" id="ar-copy">URLをコピー</button>
                <a class="ar-share" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(title + ' — 伏流')}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer">X でシェア</a>
                ${back}
            </div>`);
        $('#ar-copy').addEventListener('click', e => {
            const b = e.currentTarget;
            const done = () => { b.textContent = 'コピーしました'; b.classList.add('is-done'); setTimeout(() => { b.textContent = 'URLをコピー'; b.classList.remove('is-done'); }, 2000); };
            if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
        });
    }

    // ------------------------------------------------------------ いいね・コメント（記事だけ。このブラウザに保存）
    if (KIND === 'article') {
        const LK = 'fk_likes_' + ID, LD = 'fk_liked_' + ID, CM = 'fk_comments_' + ID;
        main.insertAdjacentHTML('beforeend', `
            <section class="ar-react">
                <div class="ar-react__in">
                    <div>
                        <h2>反応<small>REACTION</small></h2>
                        <button class="like-btn" id="like-btn" type="button" aria-label="いいね">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                            <span id="like-count">0</span>
                        </button>
                        <p class="reaction-note">※ いいね・コメントはこのブラウザにだけ保存されます</p>
                    </div>
                    <div>
                        <form class="comment-form" id="comment-form">
                            <input type="text" id="comment-nick" placeholder="ニックネーム" required maxlength="30">
                            <textarea id="comment-text" placeholder="感想や問いを残す…" required maxlength="500" rows="4"></textarea>
                            <button type="submit" class="comment-submit">残す</button>
                        </form>
                        <div id="comments-list"></div>
                    </div>
                </div>
            </section>`);
        const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } };
        const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
        const likeUI = () => { $('#like-btn').classList.toggle('is-liked', get(LD) === '1'); $('#like-count').textContent = parseInt(get(LK, '0'), 10) || 0; };
        $('#like-btn').addEventListener('click', () => {
            const liked = get(LD) === '1', n = parseInt(get(LK, '0'), 10) || 0;
            set(LD, liked ? '0' : '1'); set(LK, String(liked ? Math.max(0, n - 1) : n + 1)); likeUI();
        });
        const comments = () => { try { return JSON.parse(get(CM, '[]')) || []; } catch (e) { return []; } };
        const renderComments = () => {
            const list = comments();
            $('#comments-list').innerHTML = list.length
                ? list.map(c => `<div class="comment-item"><div class="comment-meta"><span class="comment-nick">${esc(c.nick)}</span><span class="comment-date">${esc(c.date)}</span></div><p class="comment-body">${esc(c.text)}</p></div>`).join('')
                : '<p class="no-comments">まだコメントはありません。</p>';
        };
        $('#comment-form').addEventListener('submit', e => {
            e.preventDefault();
            const nick = $('#comment-nick').value.trim(), text = $('#comment-text').value.trim();
            if (!nick || !text) return;
            const d = new Date();
            const list = comments();
            list.push({ nick, text, date: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` });
            set(CM, JSON.stringify(list));
            $('#comment-nick').value = ''; $('#comment-text').value = '';
            renderComments();
        });
        likeUI(); renderComments();
    }

    // ------------------------------------------------------------ 部品：記事カード／ニュースの行
    function articleCard(a, i) {
        const img = a.thumb || a.cover;
        const x = a.thumb ? a.thumbX : a.coverX, y = a.thumb ? a.thumbY : a.coverY;
        const md = img
            ? `<span class="md"><img class="duo" src="${ROOT}${esc(img)}" alt="" loading="lazy" style="object-position:${pos(x, y)}"></span>`
            : `<span class="md md--tp tp--${esc(a.cat)} tp--q"><span class="tp__k"><span>${esc(CAT_EN[a.cat] || 'ARTICLE')}</span><span>FUKURYU</span></span><span class="tp__t">${esc(String(a.excerpt || a.title).replace(/…$/, ''))}</span></span>`;
        return `<a class="mc rv" style="--rd:${i * 0.08}s" href="${ROOT}${esc(a.url)}">
            ${md}
            <span class="mt"><span class="mt__c cat--${esc(a.cat)}">${esc(CATS[a.cat] || '記事')}</span><time>${esc(a.date)}</time></span>
            <span class="mc__t">${esc(a.title)}</span>
            ${a.author ? `<span class="mc__by">${esc(fmtName(a.author))}</span>` : ''}
        </a>`;
    }
    function newsRow(n, i) {
        const c = NEWS_CATS[n.cat] || NEWS_CATS.info;
        return `<li class="rv" style="--rd:${Math.min(i, 8) * 0.04}s"><a class="nw" href="${ROOT}${esc(n.url)}">
            <span class="nw__im${n.cover ? '' : ' nw__im--none'}" aria-hidden="true">${n.cover ? `<img src="${ROOT}${esc(n.cover)}" alt="" loading="lazy" style="object-position:${n.coverX ?? 50}% ${n.coverY ?? 50}%">` : '<i>NEWS</i>'}</span>
            <time class="nw__d">${esc(n.date)}</time>
            <span class="nw__c">${esc(c[1])}</span>
            <span class="nw__t">${esc(n.title)}${n.period ? `<small>${esc(n.period)}${n.venue ? '　' + esc(n.venue) : ''}</small>` : ''}</span>
            <span class="nw__go" aria-hidden="true">→</span>
        </a></li>`;
    }
    const byDate = (a, b) => String(b.date).replace(/\D/g, '').localeCompare(String(a.date).replace(/\D/g, ''));

    // ------------------------------------------------------------ ほかの記事／ほかのニュース
    if (KIND === 'article') {
        main.insertAdjacentHTML('beforeend', `<section class="ar-more" id="ar-more" hidden><div class="ar-more__in">
            <div class="ar-more__head">${SERIES
                ? `<h2><span>SERIES</span><b id="ar-more-series">この連載</b>のほかの回</h2><a href="${ROOT}projects/${esc(SERIES)}.html">連載の一覧へ →</a>`
                : `<h2><span>MORE ARTICLES</span>記事層の、ほかの記事</h2><a href="${ROOT}index.html#article">すべて見る →</a>`}</div>
            <div class="ar-more__grid" id="ar-more-grid"></div></div></section>`);
        const SELF = 'articles/' + ID + '.html';
        Promise.all([getJSON('articles/manifest.json'), getJSON('collaborators/manifest.json'), SERIES ? getJSON('projects/manifest.json') : []]).then(([list, collabs, projects]) => {
            list = Array.isArray(list) ? list : [];
            const me = list.find(a => a.url === SELF);
            // 関わったコラボレーター（#名前 → コラボレーターのページのその人）
            const tags = tagsHTML(peopleOf(me, Array.isArray(collabs) ? collabs : []));
            const after = $('.ar-body .ar-after');
            if (tags && after && !$('.ar-tags', body)) after.insertAdjacentHTML('beforebegin', tags);
            let others;
            if (SERIES) {
                const pj = (Array.isArray(projects) ? projects : []).find(p => p.id === SERIES);
                const name = pj ? pj.title : '連載';
                const eps = list.filter(a => a.series === SERIES).sort((a, b) => -byDate(a, b));   // 古い順＝第1回から
                const n = eps.findIndex(a => a.url === SELF);
                const link = $('#ar-series-link'); if (link) link.textContent = pj ? (pj.en || pj.title) : 'SERIES';
                const jp = $('#ar-badge-jp'); if (jp && n >= 0) jp.textContent = `${name} 第${n + 1}回`;
                const mh = $('#ar-more-series'); if (mh) mh.textContent = name;
                const prev = eps[n - 1], next = eps[n + 1];
                if (after && (prev || next)) after.insertAdjacentHTML('afterend', `<nav class="ar-snav" aria-label="連載の前後の回">
                    ${prev ? `<a class="ar-snav__prev" href="${ROOT}${esc(prev.url)}"><small>← 前の回　第${n}回</small>${esc(prev.title)}</a>` : '<span></span>'}
                    ${next ? `<a class="ar-snav__next" href="${ROOT}${esc(next.url)}"><small>次の回　第${n + 2}回 →</small>${esc(next.title)}</a>` : '<span></span>'}
                </nav>`);
                others = eps.filter(a => a.url !== SELF).reverse().slice(0, 3);
            } else {
                others = list.filter(a => a.url && a.url !== SELF && !a.series).sort(byDate).slice(0, 3);
            }
            if (!others.length) return;
            $('#ar-more-grid').innerHTML = others.map(articleCard).join('');
            $('#ar-more').hidden = false;
            reveal();
        });
    }
    if (KIND === 'news') {
        main.insertAdjacentHTML('beforeend', `<section class="ar-more ar-more--news" id="ar-more" hidden><div class="ar-more__in">
            <div class="ar-more__head"><h2><span>MORE NEWS</span>ほかのお知らせ</h2><a href="${ROOT}news/">すべて見る →</a></div>
            <ol class="nwl" id="ar-more-grid"></ol></div></section>`);
        getJSON('news/manifest.json').then(list => {
            const others = (Array.isArray(list) ? list : []).filter(n => n.url && n.url !== 'news/' + ID + '.html').sort(byDate).slice(0, 5);
            if (!others.length) return;
            $('#ar-more-grid').innerHTML = others.map(newsRow).join('');
            $('#ar-more').hidden = false;
            reveal();
        });
    }

    // ------------------------------------------------------------ 一覧ページ：ニュース一覧
    const newsAll = $('#news-all');
    if (newsAll) {
        let all = [], filter = 'all';
        const fbox = $('#news-filters');
        const draw = () => {
            const list = filter === 'all' ? all : all.filter(n => n.cat === filter);
            newsAll.innerHTML = list.length ? list.map(newsRow).join('') : '<li class="nwl__empty">まだお知らせはありません。</li>';
            if (fbox) {
                const counts = {};
                all.forEach(n => { counts[n.cat] = (counts[n.cat] || 0) + 1; });
                fbox.innerHTML = ['all', ...Object.keys(NEWS_CATS).filter(k => counts[k])].map(k =>
                    `<button type="button" data-cat="${k}" class="${filter === k ? 'is-on' : ''}">${k === 'all' ? 'すべて' : esc(NEWS_CATS[k][0])}<small>${k === 'all' ? all.length : counts[k]}</small></button>`).join('');
            }
            reveal();
        };
        if (fbox) fbox.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.cat; draw(); } });
        getJSON('news/manifest.json').then(list => { all = (Array.isArray(list) ? list : []).slice().sort(byDate); draw(); });
    }

    // ------------------------------------------------------------ 企画：連載の一覧（#series-list）
    const slist = $('#series-list');
    if (slist) {
        const sid = slist.dataset.series;
        getJSON('articles/manifest.json').then(list => {
            const eps = (Array.isArray(list) ? list : []).filter(a => a.series === sid).sort((a, b) => -byDate(a, b));   // 古い順
            const cnt = $('#series-count');
            if (cnt) cnt.innerHTML = eps.length ? `全 <b>${eps.length}</b> 回` : '';
            slist.innerHTML = eps.length ? eps.map((a, i) => {
                const img = a.thumb || a.cover, x = a.thumb ? a.thumbX : a.coverX, y = a.thumb ? a.thumbY : a.coverY;
                return `<li class="sr rv" style="--rd:${Math.min(i, 4) * 0.06}s"><a href="${ROOT}${esc(a.url)}">
                    <span class="sr__no"><small>第</small>${String(i + 1).padStart(2, '0')}<small>回</small></span>
                    <span class="sr__img">${img ? `<img class="duo" src="${ROOT}${esc(img)}" alt="" loading="lazy" style="object-position:${pos(x, y)}">` : `<span class="sr__blank">SERIES</span>`}</span>
                    <span class="sr__txt">
                        <span class="mt"><span class="mt__c cat--${esc(a.cat)}">${esc(CATS[a.cat] || '記事')}</span><time>${esc(a.date)}</time></span>
                        <span class="sr__t">${esc(a.title)}</span>
                        ${a.excerpt ? `<span class="sr__x">${esc(a.excerpt)}</span>` : ''}
                        ${a.author ? `<span class="sr__by">${esc(fmtName(a.author))}</span>` : ''}
                    </span>
                </a></li>`;
            }).reverse().join('') : '<li class="nwl__empty">まだ公開された回はありません。</li>';   // 新しい回が上
            reveal();
        });
    }

    // ------------------------------------------------------------ 企画：日常を地図（#photo-map）。3列。PCはマウスを乗せると日付とメモ。写真を押す（タップする）と、背景を暗くぼかして本来の比率で大きく開く
    const pmap = $('#photo-map');
    if (pmap) {
        // 並びはいつも新しい順。投稿順＝足した順（manifest の後ろほど新しい）、日付順＝写真の日付（同じ日は投稿順）
        let photos = [], sort = 'post', shown = [];
        const dkey = p => String(p.date || '').replace(/[^0-9]/g, '');
        const draw = () => {
            const list = photos.map((p, n) => ({ p, n }));
            list.sort((a, b) => (sort === 'date' && dkey(b.p).localeCompare(dkey(a.p))) || b.n - a.n);
            shown = list.map(x => x.p);
            pmap.innerHTML = list.length ? list.map(({ p }, i) => `
                <figure class="pm rv" tabindex="0" role="button" aria-label="写真を大きく見る${p.date ? '（' + esc(p.date) + '）' : ''}" data-i="${i}" style="--rd:${(i % 3) * 0.05}s">
                    <img src="${ROOT}${esc(p.src)}" alt="${esc(p.memo || '')}" loading="lazy"${p.ratio ? '' : ` style="object-position:${pos(p.x, p.y)}"`}>
                    ${p.date || p.memo ? `<figcaption class="pm__cap">${p.date ? `<time>${esc(p.date)}</time>` : ''}${p.memo ? `<span>${esc(p.memo).replace(/\n/g, '<br>')}</span>` : ''}</figcaption>` : ''}
                </figure>`).join('') : '<p class="nwl__empty">まだ写真はありません。</p>';
            reveal();
        };
        getJSON('projects/nichijo/manifest.json').then(list => {
            photos = Array.isArray(list) ? list : [];
            const cnt = $('#photo-count');
            if (cnt) cnt.innerHTML = photos.length ? `<b>${photos.length}</b> PHOTOS` : '';
            draw();
        });
        // 投稿順 ⇄ 日付順、スクエア ⇄ オリジナル（F・S・P・M で切り取った本来の比率）
        const bar = $('.pm-bar');
        if (bar) bar.addEventListener('click', e => {
            const b = e.target.closest('button[data-view], button[data-sort]');
            if (!b) return;
            $$('button', b.parentNode).forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
            if (b.dataset.view) pmap.classList.toggle('is-natural', b.dataset.view === 'natural');
            else if (b.dataset.sort !== sort) { sort = b.dataset.sort; draw(); }
        });
        // 大きく見る（ライトボックス）：背景を暗くぼかし、写真を本来の比率で画面の真ん中に。
        // 閉じる＝背景・×・Esc。前後＝矢印ボタン・←→キー・スマホは左右にスワイプ
        const lb = document.createElement('div');
        lb.className = 'lb';
        lb.hidden = true;
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.setAttribute('aria-label', '写真');
        lb.innerHTML = `
            <button class="lb__close" type="button" aria-label="閉じる"><span aria-hidden="true">×</span></button>
            <button class="lb__nav lb__nav--prev" type="button" aria-label="前の写真"><span aria-hidden="true">‹</span></button>
            <figure class="lb__fig"><img class="lb__img" alt=""><figcaption class="lb__cap"><time></time><span></span></figcaption></figure>
            <button class="lb__nav lb__nav--next" type="button" aria-label="次の写真"><span aria-hidden="true">›</span></button>
            <p class="lb__no" aria-live="polite"></p>`;
        document.body.appendChild(lb);
        let at = -1, back = null;
        const img = $('.lb__img', lb), cap = $('.lb__cap', lb);
        const show = i => {
            if (!shown.length) return;
            at = (i + shown.length) % shown.length;
            const p = shown[at];
            img.removeAttribute('src');
            if (p.w && p.h) { img.width = p.w; img.height = p.h; } else { img.removeAttribute('width'); img.removeAttribute('height'); }
            img.src = ROOT + p.src;
            img.alt = p.memo || '';
            $('time', cap).textContent = p.date || '';
            $('span', cap).innerHTML = esc(p.memo || '').replace(/\n/g, '<br>');
            cap.hidden = !p.date && !p.memo;
            $('.lb__no', lb).textContent = `${at + 1} / ${shown.length}`;
            $$('.lb__nav', lb).forEach(b => b.hidden = shown.length < 2);
        };
        const open = i => {
            back = document.activeElement;
            show(i);
            lb.hidden = false;
            document.documentElement.classList.add('lb-lock');
            requestAnimationFrame(() => lb.classList.add('is-on'));
            $('.lb__close', lb).focus({ preventScroll: true });
        };
        const close = () => {
            if (lb.hidden) return;
            lb.classList.remove('is-on');
            document.documentElement.classList.remove('lb-lock');
            setTimeout(() => { lb.hidden = true; img.removeAttribute('src'); }, 220);
            if (back && back.focus) back.focus({ preventScroll: true });
        };
        pmap.addEventListener('click', e => {
            const f = e.target.closest('.pm[data-i]');
            if (f) open(+f.dataset.i);
        });
        pmap.addEventListener('keydown', e => {
            const f = e.target.closest('.pm[data-i]');
            if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(+f.dataset.i); }
        });
        lb.addEventListener('click', e => {
            if (e.target.closest('.lb__nav--prev')) return show(at - 1);
            if (e.target.closest('.lb__nav--next')) return show(at + 1);
            if (e.target.closest('.lb__img, .lb__cap')) return;
            close();   // 背景・×
        });
        document.addEventListener('keydown', e => {
            if (lb.hidden) return;
            if (e.key === 'Escape') close();
            else if (e.key === 'ArrowLeft') show(at - 1);
            else if (e.key === 'ArrowRight') show(at + 1);
        });
        let sx = null, sy = 0;
        lb.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
        lb.addEventListener('touchend', e => {
            if (sx === null) return;
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            sx = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
        });
    }

    // ------------------------------------------------------------ 企画：関わった人（#project-tags）
    const ptags = $('#project-tags');
    if (ptags) {
        const pid = ptags.dataset.project;
        Promise.all([getJSON('projects/manifest.json'), getJSON('collaborators/manifest.json'), getJSON('articles/manifest.json')]).then(([pjs, collabs, arts]) => {
            const pj = (Array.isArray(pjs) ? pjs : []).find(p => p.id === pid);
            const authors = (Array.isArray(arts) ? arts : []).filter(a => a.series === pid).map(a => a.author).join(' ');
            ptags.innerHTML = tagsHTML(peopleOf(pj || {}, Array.isArray(collabs) ? collabs : [], authors));
        });
    }

    // ------------------------------------------------------------ 一覧ページ：コラボレーター
    const cgrid = $('#collab-grid');
    if (cgrid) {
        const SNS = { website: 'Website', instagram: 'Instagram', twitter: 'X', note: 'note', youtube: 'YouTube', other: 'Link' };
        Promise.all([getJSON('collaborators/manifest.json'), getJSON('articles/manifest.json'), getJSON('projects/manifest.json'), radioEpisodes()]).then(([list, arts, pjs, eps]) => {
            list = Array.isArray(list) ? list : [];
            arts = (Array.isArray(arts) ? arts : []).slice().sort(byDate);
            pjs = Array.isArray(pjs) ? pjs : [];
            eps = Array.isArray(eps) ? eps : [];
            const worksOf = c => [
                ...pjs.filter(p => (p.collabs || []).includes(c.id)).map(p => ({ k: '企画', t: p.title, u: ROOT + p.url })),
                ...arts.filter(a => (a.collabs || []).includes(c.id) || namedIn(a.author, c)).map(a => ({ k: a.series ? '連載' : '記事', t: a.title, u: ROOT + a.url })),
                ...eps.filter(e => (e.collabs || []).includes(c.id) || namedIn(e.guest, c)).map(e => ({ k: '出演', t: `${e.ep || ''} ${stripTags(e.title)}`.trim(), u: spotifyUrl(e.id), ext: true })),
            ];
            const worksHTML = c => {
                const w = worksOf(c);
                if (!w.length) return '';
                const ul = `<ul>${w.map(x =>
                    `<li><a href="${esc(x.u)}"${x.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="cb__wk">${x.k}</span><span class="cb__wt">${esc(x.t)}</span><span class="cb__wg" aria-hidden="true">${x.ext ? '↗' : '→'}</span></a></li>`).join('')}</ul>`;
                // 3つ以上は矢印の中にまとめ、押すと全部ひらく
                return w.length >= 3
                    ? `<details class="cb__works"><summary class="cb__works-h">関わったコンテンツ<b>${w.length}件</b><i aria-hidden="true"></i></summary>${ul}</details>`
                    : `<div class="cb__works"><p class="cb__works-h">関わったコンテンツ</p>${ul}</div>`;
            };
            const cnt = $('#collab-count');
            if (cnt) cnt.innerHTML = list.length ? `<b>${list.length}</b> PEOPLE` : '';
            cgrid.innerHTML = list.length ? list.map((c, i) => {
                const links = Object.keys(SNS).filter(k => c[k] && String(c[k]).trim());
                return `<article class="cb rv"${c.id ? ` id="c-${esc(c.id)}"` : ''} style="--rd:${(i % 2) * 0.08}s">
                    <div class="cb__img">${c.photo ? `<img src="${ROOT}${esc(c.photo)}" alt="${esc(c.name)}" loading="lazy" style="object-position:${pos(c.photoX, c.photoY)}">` : `<span>${esc((c.name || '?').charAt(0))}</span>`}${c.photo && c.photoCredit ? `<span class="ph-credit"><b>PHOTO</b>${esc(fmtName(c.photoCredit))}</span>` : ''}</div>
                    <div class="cb__body">
                        <p class="cb__no">No.${String(list.length - i).padStart(2, '0')}${c.role ? `<span>${esc(c.role)}</span>` : ''}</p>
                        <h2 class="cb__name">${esc(fmtName(c.name))}</h2>
                        ${c.bio ? `<p class="cb__bio">${esc(c.bio).replace(/\n/g, '<br>')}</p>` : ''}
                        ${[[c.question, c.answer], [c.question2, c.answer2]].filter(([q, a]) => q || a).map(([q, a]) => `<div class="cb__qa">${q ? `<p class="cb__q"><b>Q.</b>${esc(q)}</p>` : ''}${a ? `<p class="cb__a">${esc(a).replace(/\n/g, '<br>')}</p>` : ''}</div>`).join('')}
                        ${links.length ? `<p class="cb__links">${links.map(k => `<a href="${esc(c[k])}" target="_blank" rel="noopener noreferrer">${SNS[k]} ↗</a>`).join('')}</p>` : ''}
                        ${worksHTML(c)}
                    </div>
                </article>`;
            }).join('') : '<p class="nwl__empty">現在、登録されているご協力者はいません。</p>';
            reveal();
            focusCollab(true);
        });
        // トップで押した人（#c-<id>）を正面に。フォントの読み込みで位置がずれたら合わせ直す
        function focusCollab(first) {
            let id = '';
            try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
            const el = id && document.getElementById(id);
            if (!el || !el.classList.contains('cb')) return;
            $$('.cb.is-focus').forEach(x => x.classList.remove('is-focus'));
            el.classList.add('is-in', 'is-focus');
            const go = () => el.scrollIntoView({ block: 'start', behavior: 'instant' });
            go();
            if (first) {
                requestAnimationFrame(go);
                if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (window.scrollY > 0) go(); });
            }
        }
        window.addEventListener('hashchange', () => focusCollab(false));
    }

    // ------------------------------------------------------------ フッター
    document.body.insertAdjacentHTML('beforeend', `
        <footer class="ar-foot"><div class="ar-foot__in">
            <a href="${ROOT}index.html"><img class="ar-foot__logo" src="${ROOT}fukuryu-logo.png" alt="伏流"></a>
            <ul>
                <li><a href="${ROOT}index.html">トップ</a></li>
                <li><a href="${ROOT}news/">NEWS</a></li>
                <li><a href="${ROOT}index.html#article">記事</a></li>
                <li><a href="${ROOT}index.html#project">企画</a></li>
                <li><a href="${ROOT}index.html#radio">配信</a></li>
                <li><a href="${ROOT}tokubetsu-kyoryoku.html">コラボレーター</a></li>
                <li><a href="https://open.spotify.com/show/6TLeThJuz0o47VzxMjzZap" target="_blank" rel="noopener noreferrer">Spotify</a></li>
                <li><a href="https://www.instagram.com/fukuliu.from.art" target="_blank" rel="noopener noreferrer">Instagram</a></li>
            </ul>
            <div class="ar-foot__base"><span>&copy; 2026 FUKURYU / ART Platform</span><span>Designed in Kansai.</span></div>
        </div></footer>`);

    // ------------------------------------------------------------ 読んだ深さ・目次の現在地（記事だけ）
    const toc = $$('.ar-toc a[href^="#"]');
    const depthEl = $('#ar-depth'), bar = $('.ar-progress'), mbar = $('.ar-mprog');
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            if (body && bar) {
                const r = body.getBoundingClientRect();
                const p = Math.max(0, Math.min(1, (innerHeight * 0.5 - r.top) / Math.max(1, r.height)));
                bar.style.setProperty('--p', (p * 100).toFixed(1) + '%');
                bar.style.opacity = r.bottom < innerHeight * 0.45 ? 0 : 1;
                mbar.style.setProperty('--p', (p * 100).toFixed(1) + '%');
                depthEl.textContent = SERIES ? `−${(20 + p * 7).toFixed(1)}m` : `−${(8 + p * 12).toFixed(1)}m`;
            }
            if (toc.length) {
                let active = null;
                toc.forEach(a => { const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); if (t && t.getBoundingClientRect().top <= 140) active = a; });
                toc.forEach(a => a.classList.toggle('is-active', a === active));
            }
        });
    }

    // ------------------------------------------------------------ スクロールで出す
    let io = null;
    function reveal() {
        if (REDUCED || !('IntersectionObserver' in window)) { $$('.rv').forEach(el => el.classList.add('is-in')); return; }
        if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
        $$('.rv:not(.is-in)').forEach(el => io.observe(el));
    }

    addEventListener('scroll', onScroll, { passive: true });
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(ridge, 120); onScroll(); });
    ridge(); onScroll(); reveal();
    document.fonts && document.fonts.ready.then(ridge);
})();
