/* =====================================================================
   企画「ちゃんすシアター」（chance.js）
   <main data-cs="lobby">  … ロビー（ドアのタワー）projects/chance.html
   <main data-cs="screen"> … シアター（上映）projects/chance/screen.html?w=作品のid
   データは projects/chance/manifest.json（works・channel）。作品は公開日の古い順に第1話・第2話…
   ヘッダー・フッター・#名前は article.js が入れる。
   ===================================================================== */
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const main = $('main[data-cs]');
    if (!main) return;
    const MODE = main.dataset.cs;
    const ROOT = document.body.dataset.root != null ? document.body.dataset.root : '../';
    const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const nl = s => esc(s).replace(/\n/g, '<br>');
    const getJSON = (u, fb) => fetch(ROOT + u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : fb).catch(() => fb);
    const KINDS = [
        ['study', '習作', 'STUDY'], ['drawing', 'ドローイング', 'DRAWING'], ['storyboard', '絵コンテ', 'STORYBOARD'],
        ['timesheet', 'タイムシート', 'TIMESHEET'], ['other', 'その他', 'OTHERS'],
    ];
    const KIND = Object.fromEntries(KINDS.map(k => [k[0], k]));

    // ------------------------------------------------------------ YouTube
    function ytId(u) {
        u = String(u || '').trim();
        if (/^[\w-]{11}$/.test(u)) return u;
        const m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
        return m ? m[1] : '';
    }
    const ytThumb = (id, hi) => `https://i.ytimg.com/vi/${id}/${hi ? 'maxresdefault' : 'hqdefault'}.jpg`;
    const ytEmbed = id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    // 高画質のサムネがない動画は 120px の灰色が返るので、そのときは標準のサムネに替える
    window.csThumbFix = img => { if (img.naturalWidth && img.naturalWidth <= 120 && img.dataset.fb) { img.src = img.dataset.fb; img.removeAttribute('data-fb'); } };
    function posterOf(w, hi) {
        if (!w) return '';
        if (w.poster) return ROOT + w.poster;
        const id = ytId(w.youtube);
        return id ? ytThumb(id, hi) : '';
    }
    function posterImg(w, cls, hi) {
        const src = posterOf(w, hi);
        if (!src) return '';
        const id = !w.poster && ytId(w.youtube);
        const fb = hi && id ? ` data-fb="${ytThumb(id, false)}" onload="csThumbFix(this)"` : '';
        const posStyle = w.poster ? ` style="object-position:${w.posterX ?? 50}% ${w.posterY ?? 50}%"` : '';
        return `<img class="${cls}" src="${esc(src)}" alt=""${fb}${posStyle} loading="lazy">`;
    }

    // ------------------------------------------------------------ 話の並び：古い順に第1話から（episodes() はロビーの段）
    // 話の並び・描画は tower.js（ChanceTower）
    const TW = window.ChanceTower;
    const program = data => ({ works: TW.episodes(data) });
    const statusOf = TW.statusOf, draftDoor = TW.draftDoor;
    const doorSrc = w => w && w.door ? ROOT + w.door : '';
    const screenUrl = (w, fromLobby) => `${fromLobby ? 'chance/' : ''}screen.html?w=${encodeURIComponent(w.id)}`;

    Promise.all([getJSON('projects/chance/manifest.json', {}), getJSON('projects/manifest.json', [])]).then(([data, projects]) => {
        data = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
        const project = (Array.isArray(projects) ? projects : []).find(p => p.id === 'chance') || {};
        const pg = program(data);
        if (MODE === 'lobby') lobby(pg, data, project);
        else screen(pg, data, project);
    });

    // ================================================================
    //  ロビー：ドアのタワー（集合住宅）。1話＝ドア1枚、3話で1階ぶん上に伸びる。
    //  絵は朴蒼樹さんの絵のテイスト：少し震えた黒い手描きの線（角ではみ出す）・べた塗り・マーカーの影。
    //  ドアの絵（works[].door）はアーティストが描いた正方形の画像。白い紙は乗算で壁に溶ける。
    // ================================================================

    function lobby(pg, data, project) {
        const title = project.title || 'ちゃんすシアター', en = project.en || 'CHANSU THEATER';
        if (project.title) { $$('[data-cs-title]').forEach(e => e.textContent = project.title); document.title = `${project.title} — FUKURYU`; }
        if (project.en) $$('[data-cs-en]').forEach(e => e.textContent = project.en);
        const ch = $('#cs-channel');
        if (ch) { if (data.channel) { ch.href = data.channel; ch.hidden = false; } else ch.hidden = true; }

        const eps = pg.works;                                   // 第1話から
        const showing = eps.filter(w => statusOf(w) === 'showing');
        const latest = showing[showing.length - 1];
        const nextUp = eps.find(w => statusOf(w) === 'soon');
        const now = $('#cs-now');
        if (now) now.innerHTML = eps.length
            ? `<div><dt>いま</dt><dd>第<b>${showing.length ? eps.indexOf(latest) + 1 : 0}</b>話まで</dd></div>${nextUp ? `<div><dt>つぎの話</dt><dd>${esc(nextUp.title)}<small>${nextUp.date ? esc(nextUp.date) + ' 公開予定' : '準備中'}</small></dd></div>` : ''}`
            : `<div><dt>いま</dt><dd>第1話を準備中</dd></div>${TW.stockOf(data).length ? `<div><dt>届いたドア</dt><dd><b>${TW.stockOf(data).length}</b>枚</dd></div>` : ''}`;
        const cnt = $('#cs-eps');
        if (cnt) cnt.textContent = eps.length ? `全${eps.length}話` : 'まだありません';
        const stock = TW.stockOf(data);

        tower(data, en, title);

        // 上映中の話のドア（と一覧）を押したら、そのまま画面いっぱいで再生する。
        // 全画面と音つきの自動再生は「押した」その場でないと許されないので、ページを移らずにこのページの上で開く。
        // 準備中の話・新しいタブで開く（⌘／Ctrl／Shift／中ボタン）ときは、ふつうにその話の部屋（screen.html）へ
        main.addEventListener('click', e => {
            const a = e.target.closest('a[data-w]');
            if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const w = eps.find(x => x.id === a.dataset.w);
            if (!w || statusOf(w) !== 'showing' || !ytId(w.youtube)) return;
            e.preventDefault();
            player(w, eps.indexOf(w) + 1, a);
        });

        // 話の一覧（新しい話から）
        const list = $('#cs-list');
        if (list) list.innerHTML = eps.length ? eps.slice().reverse().map(w => {
            const no = eps.indexOf(w) + 1, st = statusOf(w);
            const meta = [w.date ? (st === 'showing' ? w.date : w.date + ' 公開予定') : '', w.place, w.duration ? `${w.duration}` : ''].filter(Boolean).map(esc).join('　');
            return `<li><a class="tw-ep" href="${screenUrl(w, true)}" data-w="${esc(w.id)}">
                <span class="tw-ep__im">${doorSrc(w) ? `<img class="tw-ep__door" src="${esc(doorSrc(w))}" data-door alt="" loading="lazy">` : posterImg(w, '', false) || draftDoor(no)}</span>
                <span class="tw-ep__no">第<b>${no}</b>話<i class="tw-st tw-st--${st}">${st === 'showing' ? '上映中' : '近日'}</i></span>
                <span class="tw-ep__t">${esc(w.title)}</span>
                ${meta ? `<span class="tw-ep__m">${meta}</span>` : ''}
            </a></li>`;
        }).join('') : `<li class="tw-none">${stock.length ? `第1話のドアはもうできています（タワーの1階）。公開までもう少しお待ちください。` : '最初の話を準備しています。ドアが1枚できたら、ここに並びます。'}</li>`;
        if (list) ChanceTower.clearPaper(list);
    }

    function tower(data, en, ja) {
        const host = $('#cs-tower');
        if (!host || !window.ChanceTower) return;
        const t = ChanceTower.build({ data, root: ROOT, link: true, en, ja, href: w => screenUrl(w, true) });
        host.innerHTML = t.html;
        const sky = $('#cs-sky');
        if (sky) sky.innerHTML = ChanceTower.clouds(t.eps.length + 3, 3 + t.floors * 2);
        ChanceTower.clearPaper(host);
    }

    // 画面いっぱいのプレーヤー（ロビー）
    function player(w, no, from) {
        const id = ytId(w.youtube);
        const ov = document.createElement('div');
        ov.className = 'tw-play';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', `第${no}話「${w.title}」を再生中`);
        ov.innerHTML = `<div class="tw-play__bar">
                <span class="tw-play__t"><small>第${no}話</small>${esc(w.title)}</span>
                <a class="tw-play__room" href="${screenUrl(w, true)}">この話の部屋へ（解説・資料）</a>
                <button type="button" class="tw-play__x" aria-label="閉じる">×</button>
            </div>
            <div class="tw-play__v"><iframe src="${ytEmbed(id)}&fs=1" title="${esc(w.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
        document.body.appendChild(ov);
        document.documentElement.classList.add('tw-playing');
        // 押したその場で全画面に（できないブラウザ・iPhone は、画面いっぱいの黒い幕のまま）
        let wasFull = false;
        const req = ov.requestFullscreen || ov.webkitRequestFullscreen;
        if (req) { try { const p = req.call(ov); if (p && p.then) p.then(() => { wasFull = true; }, () => {}); else wasFull = true; } catch (_) {} }
        const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
        const close = () => {
            if (!ov.isConnected) return;
            document.removeEventListener('keydown', onKey, true);
            document.removeEventListener('fullscreenchange', onFs);
            document.removeEventListener('webkitfullscreenchange', onFs);
            if (fsEl() === ov) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            ov.remove();
            document.documentElement.classList.remove('tw-playing');
            if (from && from.focus) from.focus({ preventScroll: true });
        };
        // 全画面を抜けたら（Esc など）閉じる
        const onFs = () => { if (fsEl() === ov) wasFull = true; else if (wasFull) close(); };
        const onKey = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } };
        document.addEventListener('keydown', onKey, true);
        document.addEventListener('fullscreenchange', onFs);
        document.addEventListener('webkitfullscreenchange', onFs);
        $('.tw-play__x', ov).addEventListener('click', close);
        $('.tw-play__x', ov).focus({ preventScroll: true });
    }

    // ================================================================
    //  シアター：スクリーン・作品の情報・資料のポップアップ
    // ================================================================
    function screen(pg, data, project) {
        const id = new URLSearchParams(location.search).get('w') || '';
        const idx = pg.works.findIndex(w => w.id === id);
        const root = $('#cs-root');
        if (idx < 0) {
            root.innerHTML = `<section class="cs-hall cs-hall--none"><div class="cs-lost"><p class="cs-lost__k">NO SCREENING</p><p>この上映は見つかりませんでした。</p><a class="cs-btn" href="../chance.html">ロビーに戻る</a></div></section>`;
            return;
        }
        const w = pg.works[idx], st = statusOf(w), no = idx + 1;
        const vid = ytId(w.youtube);
        const ptitle = project.title || 'ちゃんすシアター';
        document.title = `${w.title} — ${ptitle} — FUKURYU`;
        const md = document.querySelector('meta[name="description"]');
        if (md && w.desc) md.setAttribute('content', String(w.desc).slice(0, 110));
        const room = `第${no}話`;
        const prev = pg.works[idx - 1], next = pg.works[idx + 1];
        const mats = (Array.isArray(w.materials) ? w.materials : []).filter(x => x && (x.src || ytId(x.youtube)));

        root.innerHTML = `
        <section class="cs-hall" id="cs-hall">
            <div class="cs-hall__top">
                <a class="cs-back" href="../chance.html">← ロビー</a>
                <p class="cs-room"><b>${esc(room)}</b><span>${esc(ptitle)}</span></p>
            </div>
            <div class="cs-stage">
                <span class="cs-curtain cs-curtain--l" aria-hidden="true"></span>
                <span class="cs-curtain cs-curtain--r" aria-hidden="true"></span>
                <div class="cs-screen" id="cs-screen">
                    ${st === 'showing'
                        ? `<button class="cs-poster-btn" id="cs-play" type="button" aria-label="「${esc(w.title)}」を上映する">
                               ${posterImg(w, 'cs-screen__img', true)}
                               <span class="cs-play"><i aria-hidden="true"></i>上映する</span>
                           </button>`
                        : `<div class="cs-soon">${posterImg(w, 'cs-screen__img cs-screen__img--dim', true)}
                               <p class="cs-soon__k">COMING SOON</p><p class="cs-soon__t">${esc(w.title)}</p>${w.date ? `<p class="cs-soon__d">${esc(w.date)} 公開予定</p>` : ''}</div>`}
                </div>
                <div class="cs-tools">
                    <button type="button" class="cs-tool" id="cs-wide" aria-pressed="false"><i class="cs-ico cs-ico--wide" aria-hidden="true"></i><span>拡大</span></button>
                    ${document.fullscreenEnabled || document.webkitFullscreenEnabled ? '<button type="button" class="cs-tool" id="cs-full"><i class="cs-ico cs-ico--full" aria-hidden="true"></i><span>全画面</span></button>' : ''}
                </div>
            </div>
            <div class="cs-seats" aria-hidden="true">${seats()}</div>
        </section>
        <section class="cs-info">
            <div class="cs-info__in">
                <div class="cs-info__main">
                    <p class="cs-info__k">${esc(room)}　<span class="cs-st cs-st--${st}">${st === 'showing' ? '上映中' : '準備中'}</span></p>
                    <h1 class="cs-info__t">${esc(w.title)}</h1>
                    ${w.en ? `<p class="cs-info__en">${esc(w.en)}</p>` : ''}
                    ${w.desc ? `<div class="cs-info__x">${nl(w.desc)}</div>` : ''}
                    ${mats.length ? `<button type="button" class="cs-btn cs-btn--mat" data-open-mat>資料を見る（${mats.length}点）</button>` : ''}
                </div>
                <dl class="cs-info__dl">
                    ${w.place ? `<div><dt>舞台</dt><dd>${esc(w.place)}</dd></div>` : ''}
                    ${w.date ? `<div><dt>${st === 'showing' ? '公開' : '公開予定'}</dt><dd>${esc(w.date)}</dd></div>` : ''}
                    ${w.duration ? `<div><dt>上映時間</dt><dd>${esc(w.duration)}</dd></div>` : ''}
                    ${w.credits ? `<div><dt>クレジット</dt><dd>${nl(w.credits)}</dd></div>` : ''}
                    ${vid ? `<div><dt>YouTube</dt><dd><a href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener noreferrer">YouTube で見る ↗</a></dd></div>` : ''}
                </dl>
            </div>
            <nav class="cs-pn" aria-label="ほかの話">
                ${prev ? `<a class="cs-pn__a" href="screen.html?w=${encodeURIComponent(prev.id)}"><small>← 第${idx}話</small>${esc(prev.title)}</a>` : '<span></span>'}
                <a class="cs-pn__lobby" href="../chance.html">ロビーに戻る</a>
                ${next ? `<a class="cs-pn__a cs-pn__a--next" href="screen.html?w=${encodeURIComponent(next.id)}"><small>第${idx + 2}話 →</small>${esc(next.title)}</a>` : '<span></span>'}
            </nav>
        </section>`;

        // 上映：押すまで YouTube の再生画面は読み込まない
        const hall = $('#cs-hall'), scr = $('#cs-screen');
        const play = $('#cs-play');
        if (play && vid) play.addEventListener('click', () => {
            scr.innerHTML = `<iframe src="${ytEmbed(vid)}" title="${esc(w.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
            hall.classList.add('is-playing');
            document.body.classList.add('cs-dim');
        });
        // 拡大（スクリーンを画面いっぱいに）・全画面
        const wideBtn = $('#cs-wide');
        const setWide = on => {
            hall.classList.toggle('is-wide', on);
            document.documentElement.classList.toggle('cs-lock', on);
            wideBtn.setAttribute('aria-pressed', String(on));
            $('span', wideBtn).textContent = on ? '戻す' : '拡大';
        };
        wideBtn.addEventListener('click', () => setWide(!hall.classList.contains('is-wide')));
        const fullBtn = $('#cs-full');
        if (fullBtn) fullBtn.addEventListener('click', () => {
            const el = scr;
            (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && hall.classList.contains('is-wide') && !$('.cs-mat.is-on') && $('.lb') && $('.lb').hidden) setWide(false);
        });

        // 資料
        if (mats.length) materials(mats, w);
    }

    // 客席の背もたれ（手前ほど大きく）
    function seats() {
        const rows = [{ y: 30, h: 26, n: 15, w: 1000 }, { y: 58, h: 36, n: 11, w: 1080 }, { y: 96, h: 50, n: 8, w: 1180 }];
        let out = '<svg viewBox="0 0 1000 150" preserveAspectRatio="xMidYMax slice">';
        rows.forEach((r, ri) => {
            const gap = r.w / r.n, x0 = (1000 - r.w) / 2 + (ri % 2 ? gap / 2 : 0);
            for (let i = -1; i <= r.n; i++) {
                const x = x0 + i * gap, sw = gap * 0.82;
                out += `<path d="M${(x + gap * 0.09).toFixed(1)} ${r.y + r.h + 40} V${(r.y + r.h * 0.32).toFixed(1)} Q${(x + gap * 0.09).toFixed(1)} ${r.y} ${(x + gap * 0.09 + sw * 0.18).toFixed(1)} ${r.y} H${(x + gap * 0.09 + sw * 0.82).toFixed(1)} Q${(x + gap * 0.09 + sw).toFixed(1)} ${r.y} ${(x + gap * 0.09 + sw).toFixed(1)} ${(r.y + r.h * 0.32).toFixed(1)} V${r.y + r.h + 40}Z" fill="${['#1a1213', '#140e0f', '#0d0909'][ri]}"/>`;
            }
        });
        return out + '</svg>';
    }

    // ------------------------------------------------------------ 資料：ポップアップ → 一覧 → 大きく見る
    function materials(mats, w) {
        const kinds = KINDS.filter(k => mats.some(m => (m.kind || 'other') === k[0]));
        const thumb = m => m.src ? ROOT + m.src : ytThumb(ytId(m.youtube), false);
        document.body.insertAdjacentHTML('beforeend', `
            <button type="button" class="cs-pop" id="cs-pop" data-open-mat aria-haspopup="dialog">
                <span class="cs-pop__stack" aria-hidden="true">${mats.slice(0, 3).map((m, i) => `<img src="${esc(thumb(m))}" alt="" style="--i:${i}">`).join('')}</span>
                <span class="cs-pop__tx"><small>MATERIALS</small><b>この作品の資料</b><span>${kinds.map(k => k[1]).join('・')}　${mats.length}点</span></span>
                <i class="cs-pop__go" aria-hidden="true">›</i>
            </button>
            <div class="cs-mat" id="cs-mat" role="dialog" aria-modal="true" aria-label="「${esc(w.title)}」の資料" hidden>
                <div class="cs-mat__in">
                    <header class="cs-mat__head">
                        <div><p class="cs-mat__k">MATERIALS</p><h2 class="cs-mat__t">${esc(w.title)}　の資料</h2></div>
                        <button type="button" class="cs-mat__close" aria-label="資料を閉じる">×</button>
                    </header>
                    <div class="cs-mat__tabs" role="group" aria-label="資料の種類">
                        <button type="button" class="is-on" data-k="all" aria-pressed="true">すべて<b>${mats.length}</b></button>
                        ${kinds.length > 1 ? kinds.map(k => `<button type="button" data-k="${k[0]}" aria-pressed="false">${k[1]}<b>${mats.filter(m => (m.kind || 'other') === k[0]).length}</b></button>`).join('') : ''}
                    </div>
                    <div class="cs-mat__grid" id="cs-mat-grid"></div>
                </div>
            </div>`);
        const pop = $('#cs-pop'), panel = $('#cs-mat'), grid = $('#cs-mat-grid');
        setTimeout(() => pop.classList.add('is-on'), REDUCED ? 0 : 700);
        let filter = 'all', shown = [];
        const drawGrid = () => {
            shown = mats.filter(m => filter === 'all' || (m.kind || 'other') === filter);
            grid.innerHTML = shown.map((m, i) => {
                const k = KIND[m.kind || 'other'] || KIND.other;
                const ratio = m.w && m.h ? ` style="aspect-ratio:${m.w} / ${m.h}"` : '';
                return `<button type="button" class="cs-m" data-i="${i}" aria-label="${esc(k[1] + (m.caption ? '：' + m.caption : ''))}を大きく見る">
                    <span class="cs-m__im${m.src ? '' : ' cs-m__im--v'}"${m.src ? ratio : ''}><img src="${esc(thumb(m))}" alt="" loading="lazy">${m.src ? '' : '<i class="cs-m__play" aria-hidden="true"></i>'}</span>
                    <span class="cs-m__k">${k[2]}　${k[1]}</span>
                    ${m.caption ? `<span class="cs-m__c">${esc(m.caption)}</span>` : ''}
                </button>`;
            }).join('');
        };
        drawGrid();
        let back = null;
        const openPanel = () => {
            back = document.activeElement;
            panel.hidden = false;
            document.documentElement.classList.add('cs-lock');
            requestAnimationFrame(() => panel.classList.add('is-on'));
            $('.cs-mat__close', panel).focus({ preventScroll: true });
        };
        const closePanel = () => {
            panel.classList.remove('is-on');
            if (!$('#cs-hall').classList.contains('is-wide')) document.documentElement.classList.remove('cs-lock');
            setTimeout(() => { panel.hidden = true; }, 250);
            if (back && back.focus) back.focus({ preventScroll: true });
        };
        $$('[data-open-mat]').forEach(b => b.addEventListener('click', openPanel));
        $('.cs-mat__close', panel).addEventListener('click', closePanel);
        panel.addEventListener('click', e => { if (e.target === panel) closePanel(); });
        $('.cs-mat__tabs', panel).addEventListener('click', e => {
            const b = e.target.closest('button[data-k]');
            if (!b) return;
            $$('button', b.parentNode).forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
            filter = b.dataset.k; drawGrid();
        });
        const lb = lightbox();
        grid.addEventListener('click', e => { const b = e.target.closest('.cs-m'); if (b) lb.open(shown, +b.dataset.i); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden && lb.closed()) closePanel(); });
    }

    // 大きく見る（日常を地図と同じ操作。習作の動画はその場で再生）
    function lightbox() {
        const lb = document.createElement('div');
        lb.className = 'lb cs-lb';
        lb.hidden = true;
        lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '資料');
        lb.innerHTML = `
            <button class="lb__close" type="button" aria-label="閉じる"><span aria-hidden="true">×</span></button>
            <button class="lb__nav lb__nav--prev" type="button" aria-label="前の資料"><span aria-hidden="true">‹</span></button>
            <figure class="lb__fig"><div class="cs-lb__media"></div><figcaption class="lb__cap"><time></time><span></span></figcaption></figure>
            <button class="lb__nav lb__nav--next" type="button" aria-label="次の資料"><span aria-hidden="true">›</span></button>
            <p class="lb__no" aria-live="polite"></p>`;
        document.body.appendChild(lb);
        let list = [], at = 0, back = null;
        const media = $('.cs-lb__media', lb), cap = $('.lb__cap', lb);
        const show = i => {
            at = (i + list.length) % list.length;
            const m = list[at], k = KIND[m.kind || 'other'] || KIND.other, v = !m.src && ytId(m.youtube);
            media.innerHTML = v
                ? `<div class="cs-lb__video"><iframe src="${ytEmbed(v)}" title="${esc(m.caption || k[1])}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
                : `<img class="lb__img" src="${esc(ROOT + m.src)}" alt="${esc(m.caption || k[1])}"${m.w && m.h ? ` width="${m.w}" height="${m.h}"` : ''}>`;
            $('time', cap).textContent = `${k[2]}　${k[1]}`;
            $('span', cap).textContent = m.caption || '';
            $('.lb__no', lb).textContent = `${at + 1} / ${list.length}`;
            $$('.lb__nav', lb).forEach(b => b.hidden = list.length < 2);
        };
        const close = () => {
            if (lb.hidden) return;
            lb.classList.remove('is-on');
            setTimeout(() => { lb.hidden = true; media.innerHTML = ''; }, 220);
            if (back && back.focus) back.focus({ preventScroll: true });
        };
        lb.addEventListener('click', e => {
            if (e.target.closest('.lb__nav--prev')) return show(at - 1);
            if (e.target.closest('.lb__nav--next')) return show(at + 1);
            if (e.target.closest('.lb__img, .cs-lb__video, .lb__cap')) return;
            close();
        });
        document.addEventListener('keydown', e => {
            if (lb.hidden) return;
            if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
            else if (e.key === 'ArrowLeft') show(at - 1);
            else if (e.key === 'ArrowRight') show(at + 1);
        }, true);
        let sx = null, sy = 0;
        lb.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
        lb.addEventListener('touchend', e => {
            if (sx === null) return;
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            sx = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
        });
        return {
            open(l, i) { list = l; back = document.activeElement; show(i); lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-on')); $('.lb__close', lb).focus({ preventScroll: true }); },
            closed: () => lb.hidden,
        };
    }
})();
