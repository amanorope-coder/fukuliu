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
    const dkey = w => String((w && w.date) || '').replace(/[^0-9]/g, '');
    const program = data => ({ works: episodes(data) });
    const statusOf = w => !w ? 'empty' : (w.status === 'soon' || !ytId(w.youtube)) ? 'soon' : 'showing';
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
    const PER = 3;                       // 1階のドアの数
    const FW = 600, FH = 200;            // 1階ぶんの絵の座標（幅・高さ）
    const DOOR_S = 168;                  // ドアの絵（正方形）の大きさ。ドアの下の端は紙の下から 7%
    const SLOT_X = [228, 368, 508];      // ドアの中心
    const FLOOR_Y = 184;                 // 床の高さ
    const INK = '#1d1c1a';
    const WALL = '#eceae1', WALL_SH = '#d5d1c3', SLAB = '#f5f3ec', STAIR = '#c9ccce', STAIR_SH = '#a9aeb3';
    // 朴さんの絵から取った色：[扉, 枠, 影]
    const DOOR_COLORS = [
        ['#b84b3f', '#d9d8ad', '#97392f'], ['#abbdaf', '#e8e7e1', '#8c9f91'], ['#6c9b93', '#6ad5c8', '#55807a'],
        ['#eec443', '#e8e7e1', '#cda232'], ['#55705a', '#d9d8ad', '#415a46'], ['#6193ad', '#e8e7e1', '#4b7890'],
    ];
    const f1 = v => (Math.round(v * 10) / 10).toString();
    function rng(seed) {
        let t = (seed * 2654435761) >>> 0;
        return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
    }
    // 手描きの線：両端が少しはみ出し（ときどき足りず）、真ん中がわずかにふくらむ
    function ln(r, x1, y1, x2, y2, w) {
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        const e1 = -1 + r() * 6, e2 = -1 + r() * 6, bow = (r() - 0.5) * (0.8 + L * 0.012);
        const ax = x1 - ux * e1, ay = y1 - uy * e1, bx = x2 + ux * e2, by = y2 + uy * e2;
        const cx = (ax + bx) / 2 - uy * bow, cy = (ay + by) / 2 + ux * bow;
        return `<path class="tw-k"${w ? ` style="stroke-width:${w}"` : ''} d="M${f1(ax)} ${f1(ay)}Q${f1(cx)} ${f1(cy)} ${f1(bx)} ${f1(by)}"/>`;
    }
    // 少しゆがんだ四角（塗り＋4本の線）。sides で線を描く辺を選べる（'tblr'）
    function box(r, x, y, w, h, fill, sides = 'tblr', lw) {
        const j = () => (r() - 0.5) * 2.2;
        const p = [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + j(), y + h + j()]];
        let out = fill ? `<path fill="${fill}" d="M${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}Z"/>` : '';
        if (sides.includes('t')) out += ln(r, p[0][0], p[0][1], p[1][0], p[1][1], lw);
        if (sides.includes('r')) out += ln(r, p[1][0], p[1][1], p[2][0], p[2][1], lw);
        if (sides.includes('b')) out += ln(r, p[3][0], p[3][1], p[2][0], p[2][1], lw);
        if (sides.includes('l')) out += ln(r, p[0][0], p[0][1], p[3][0], p[3][1], lw);
        return out;
    }
    // マーカーの影：端の揺れた帯
    function mk(r, x, y, w, h, color, op = 0.6) {
        const n = Math.max(3, Math.round(w / 40)), top = [], bot = [];
        for (let i = 0; i <= n; i++) {
            const xx = x + w * i / n;
            top.push(`${f1(xx)} ${f1(y + (r() - 0.5) * h * 0.35)}`);
            bot.unshift(`${f1(xx)} ${f1(y + h + (r() - 0.5) * h * 0.45)}`);
        }
        return `<path fill="${color}" opacity="${op}" d="M${top.join('L')}L${bot.join('L')}Z"/>`;
    }
    const svgOpen = (w, h, cls) => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">`;

    // 仮のドア（ドアの絵がまだない話）：アーティストのドアの絵と同じ 200×200 の紙に描く
    function draftDoor(no) {
        const r = rng(no * 97 + 13), [fill, frame, shade] = DOOR_COLORS[(no - 1) % DOOR_COLORS.length];
        const x = 52 + (r() - 0.5) * 4, y = 14, w = 96, h = 172;
        let s = svgOpen(200, 200, 'tw-draft');
        s += box(r, x, y, w, h, frame, 'tblr', 2.6);
        s += box(r, x + 6, y + 6, w - 12, h - 12, fill, 'tblr', 2.2);
        s += mk(r, x + 8, y + 8, w - 16, 9, shade, 0.55);
        const v = no % 3;
        if (v === 0) {                                           // 縦長の小窓
            s += `<rect x="${f1(x + w * 0.42)}" y="${f1(y + 34)}" width="15" height="48" rx="7.5" fill="${frame}"/>` + `<rect x="${f1(x + w * 0.42 + 4)}" y="${f1(y + 39)}" width="7" height="38" rx="3.5" fill="#4f6150"/>`;
            s += `<rect class="tw-k" x="${f1(x + w * 0.42)}" y="${f1(y + 34)}" width="15" height="48" rx="7.5" fill="none"/>`;
        } else if (v === 1) {                                    // 丸い覗き窓
            s += `<circle cx="${f1(x + w * 0.45)}" cy="${f1(y + 54)}" r="11" fill="#58605a"/><circle class="tw-k" cx="${f1(x + w * 0.45)}" cy="${f1(y + 54)}" r="11" fill="none"/>`;
        } else {                                                 // 四角い窓
            s += box(r, x + w * 0.3, y + 30, w * 0.4, 36, frame, 'tblr', 2) + box(r, x + w * 0.3 + 5, y + 35, w * 0.4 - 10, 26, '#22333c', '', 0);
        }
        s += mk(r, x + w * 0.62, y + 104, 24, 8, shade, 0.5);
        s += v === 2
            ? box(r, x + w * 0.56, y + 92, 26, 7, '#d0bb67', 'tblr', 1.8)                                   // レバー
            : `<circle cx="${f1(x + w * 0.74)}" cy="${f1(y + 98)}" r="8.5" fill="${frame}"/><circle class="tw-k" cx="${f1(x + w * 0.74)}" cy="${f1(y + 98)}" r="8.5" fill="none"/>`;  // ノブ
        return s + '</svg>';
    }

    // 1階ぶんの壁・階段・床（ドアは HTML で上に重ねる）
    function floorArt(f, slots) {
        const r = rng(f * 31 + 7);
        let s = svgOpen(FW, FH, 'tw-floor__art');
        // 外階段（左）：踊り場と、上の階へのぼる一続きの階段
        s += box(r, 22, FLOOR_Y - 2, 94, 12, STAIR, 'tblr');
        s += `<path fill="${STAIR}" d="M30 ${FLOOR_Y - 2}L108 6L116 6L116 18L44 ${FLOOR_Y - 2}Z"/>`;
        s += `<path fill="${STAIR_SH}" opacity=".7" d="M44 ${FLOOR_Y - 2}L116 18L116 30L60 ${FLOOR_Y - 2}Z"/>`;
        s += ln(r, 30, FLOOR_Y - 2, 108, 6) + ln(r, 44, FLOOR_Y - 2, 116, 18);
        for (let i = 1; i < 9; i++) { const t = i / 9, xx = 30 + 78 * t, yy = FLOOR_Y - 2 - (FLOOR_Y - 8) * t; s += ln(r, xx, yy, xx + 6, yy + 1.5, 1.4); }
        s += ln(r, 22, FLOOR_Y - 34, 30, FLOOR_Y - 34) + ln(r, 22, FLOOR_Y - 34, 22, FLOOR_Y - 2, 1.6);   // 手すり
        s += ln(r, 30, FLOOR_Y - 36, 108, -24, 1.6);
        // 壁
        s += `<rect x="112" y="-1" width="${FW - 126}" height="${FLOOR_Y + 2}" fill="${WALL}"/>`;
        s += mk(r, 112, 0, FW - 126, 13, WALL_SH, 0.75);
        s += ln(r, 112, -2, 112, FLOOR_Y) + ln(r, FW - 14, -2, FW - 14, FLOOR_Y);
        // コンクリートの型枠の穴（打ちっぱなし）
        for (let yy = 40; yy < FLOOR_Y - 10; yy += 62) for (let xx = 150; xx < FW - 30; xx += 70) s += `<circle cx="${f1(xx + (r() - 0.5) * 3)}" cy="${f1(yy + (r() - 0.5) * 3)}" r="1.6" fill="#c3beb0"/>`;
        // 室外機（ときどき）
        if (r() < 0.55) s += box(r, FW - 12, 110, 11, 44, '#e2e0d8', 'tblr', 1.6);
        // 各ドアの照明・表札・足もとの影・空き部屋
        slots.forEach((sl, k) => {
            const cx = SLOT_X[k];
            if (sl.kind === 'window') {                            // 空き部屋：小さな窓
                s += box(r, cx - 30, 62, 60, 50, '#cfe3ea', 'tblr') + ln(r, cx, 62, cx, 112, 1.6) + mk(r, cx - 30, 112, 60, 6, WALL_SH, 0.8);
                s += `<path fill="#f0e6c8" d="M${cx - 28} 64Q${cx - 14} 84 ${cx - 24} 110L${cx - 28} 110Z"/><path fill="#f0e6c8" d="M${cx + 28} 64Q${cx + 14} 84 ${cx + 24} 110L${cx + 28} 110Z"/>`;
                return;
            }
            if (sl.kind === 'next') {                              // つぎの部屋：点線のドアの形
                s += `<rect x="${cx - 46}" y="${FLOOR_Y - 146}" width="92" height="146" rx="3" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="6 6" vector-effect="non-scaling-stroke" opacity=".55"/>`;
                return;
            }
            // 照明（右上）
            s += `<circle cx="${cx + 62}" cy="${44}" r="15" fill="#f6d778" opacity=".45"/>`;
            s += ln(r, cx + 56, 36, cx + 62, 36, 1.6) + box(r, cx + 57, 36, 10, 15, INK, '', 0) + `<rect x="${cx + 59}" y="${40}" width="6" height="7" fill="#f3cd55"/>`;
            // 表札
            s += mk(r, cx + 52, 89, 26, 4, WALL_SH, 0.9) + box(r, cx + 50, 72, 28, 17, '#f4f0dd', 'tblr', 1.6);
            // 足もとの影
            s += mk(r, cx - 50, FLOOR_Y - 5, 100, 6, WALL_SH, 0.9);
        });
        // 床のスラブ
        s += box(r, 100, FLOOR_Y, FW - 98, 16, SLAB, 'tblr');
        s += `<text class="tw-fl" x="118" y="${FLOOR_Y + 12.5}">${f + 1}F</text>`;
        return s + '</svg>';
    }

    // 屋上：看板・給水タンク・階段室
    function roofArt(en, ja) {
        const r = rng(4242), H = 170, base = H - 34;
        let s = svgOpen(FW, H, 'tw-roof__art');
        // 階段室
        s += box(r, 22, base - 70, 94, 70, WALL, 'tblr') + mk(r, 22, base - 70, 94, 9, WALL_SH, 0.7) + box(r, 54, base - 44, 28, 44, '#9aa7a6', 'tblr', 1.8);
        // 看板（脚つき）
        s += ln(r, 196, base, 196, base - 34) + ln(r, 330, base, 330, base - 34) + ln(r, 196, base - 20, 330, base - 34, 1.4);
        s += box(r, 140, base - 116, 246, 84, '#f4efd9', 'tblr', 2.4) + mk(r, 144, base - 40, 238, 7, '#d9cfa8', 0.8);
        s += `<text class="tw-sign" x="263" y="${base - 76}" text-anchor="middle" textLength="${Math.min(206, en.length * 17)}" lengthAdjust="spacingAndGlyphs">${esc(en)}</text><text class="tw-sign__ja" x="263" y="${base - 52}" text-anchor="middle">${esc(ja)}</text>`;
        s += `<circle cx="154" cy="${base - 104}" r="3" fill="#b84b3f"/><circle cx="372" cy="${base - 104}" r="3" fill="#b84b3f"/>`;
        // 給水タンク
        s += ln(r, 452, base, 456, base - 30) + ln(r, 520, base, 516, base - 30) + ln(r, 452, base - 14, 520, base - 26, 1.4);
        s += box(r, 440, base - 96, 90, 66, '#7fb0c4', 'tblr') + mk(r, 444, base - 92, 82, 8, '#5f93a8', 0.7) + ln(r, 440, base - 64, 530, base - 64, 1.4);
        // アンテナ
        s += ln(r, 560, base, 560, base - 74, 1.6) + ln(r, 548, base - 62, 572, base - 62, 1.4) + ln(r, 551, base - 48, 569, base - 48, 1.4);
        // パラペット（屋上の縁）
        s += box(r, 100, base, FW - 98, H - base, SLAB, 'tblr');
        return s + '</svg>';
    }

    // 地面：郵便受け・植木・自転車・長い影
    function groundArt() {
        const r = rng(777), H = 70;
        let s = svgOpen(FW, H, 'tw-ground__art');
        s += `<path fill="#e3ded1" d="M-2400 10L3000 10L3000 ${H + 4}L-2400 ${H + 4}Z"/>` + mk(r, -160, 12, 290, 12, '#cfc8b6', 0.8);
        s += `<path class="tw-k" d="M-2400 10L3000 10"/>`;
        s += box(r, 84, 0, 520, 12, '#d9d6cc', 'tblr');
        // 自転車
        const bike = (x, c) => `<circle class="tw-k" cx="${x}" cy="-14" r="13" fill="none"/><circle class="tw-k" cx="${x + 40}" cy="-14" r="13" fill="none"/>`
            + `<path class="tw-k" fill="none" style="stroke:${c};stroke-width:2.4" d="M${x} -14L${x + 14} -34L${x + 32} -34L${x + 40} -14M${x + 14} -34L${x + 22} -14L${x} -14M${x + 22} -14L${x + 32} -34"/>` + ln(r, x + 10, -38, x + 18, -38, 1.8) + ln(r, x + 30, -38, x + 36, -42, 1.8);
        s += bike(612, '#b84b3f') + bike(-64, '#6193ad');
        // 植木鉢
        s += `<path fill="#3aa75a" d="M560 -2Q548 -36 566 -44Q584 -38 574 -2Z"/>` + box(r, 556, -6, 22, 10, '#c97a4a', 'tblr', 1.6);
        return s + '</svg>';
    }

    // 雲（白いべた塗り、線は少し途切れる）
    function cloud(r) {
        const n = 4 + Math.floor(r() * 3), parts = [];
        for (let i = 0; i < n; i++) parts.push([30 + i * (140 / n) + r() * 10, 50 + (r() - 0.5) * 16, 22 + r() * 20]);
        let fill = '', line = '';
        parts.forEach(([cx, cy, rr]) => { fill += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rr)}"/>`; });
        parts.forEach(([cx, cy, rr]) => { const a = -Math.PI * (0.15 + r() * 0.2), b = -Math.PI * (0.8 + r() * 0.15); line += `<path class="tw-k" d="M${f1(cx + rr * Math.cos(b))} ${f1(cy + rr * Math.sin(b))}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}"/>`; });
        return `<svg class="tw-cloud__art" viewBox="0 0 200 100" aria-hidden="true" focusable="false"><g fill="#fbfaf5">${fill}<rect x="20" y="50" width="160" height="${f1(30)}" rx="15"/></g>${line}${ln(r, 24, 80, 176, 80, 1.6)}</svg>`;
    }

    // 話の並び：公開日の古い順（日付のない準備中は最後）。第1話がいちばん古い
    function episodes(data) {
        return (Array.isArray(data.works) ? data.works : []).filter(w => w && w.id && w.title)
            .map((w, n) => ({ w, n }))
            .sort((a, b) => {
                const da = dkey(a.w), db = dkey(b.w);
                if (!da !== !db) return da ? -1 : 1;
                return da.localeCompare(db) || a.n - b.n;
            }).map(x => x.w);
    }
    const doorSrc = w => w && w.door ? ROOT + w.door : '';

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
            : '<div><dt>いま</dt><dd>最初の話を準備中</dd></div>';
        const cnt = $('#cs-eps');
        if (cnt) cnt.textContent = eps.length ? `全${eps.length}話` : 'まだありません';

        tower(eps, latest, en, title);

        // 話の一覧（新しい話から）
        const list = $('#cs-list');
        if (list) list.innerHTML = eps.length ? eps.slice().reverse().map(w => {
            const no = eps.indexOf(w) + 1, st = statusOf(w);
            const meta = [w.date ? (st === 'showing' ? w.date : w.date + ' 公開予定') : '', w.place, w.duration ? `${w.duration}` : ''].filter(Boolean).map(esc).join('　');
            return `<li><a class="tw-ep" href="${screenUrl(w, true)}">
                <span class="tw-ep__im">${doorSrc(w) ? `<img class="tw-ep__door" src="${esc(doorSrc(w))}" alt="" loading="lazy">` : posterImg(w, '', false) || draftDoor(no)}</span>
                <span class="tw-ep__no">第<b>${no}</b>話<i class="tw-st tw-st--${st}">${st === 'showing' ? '上映中' : '近日'}</i></span>
                <span class="tw-ep__t">${esc(w.title)}</span>
                ${meta ? `<span class="tw-ep__m">${meta}</span>` : ''}
            </a></li>`;
        }).join('') : '<li class="tw-none">最初の話を準備しています。ドアが1枚できたら、ここに並びます。</li>';
    }

    function tower(eps, latest, en, ja) {
        const host = $('#cs-tower');
        if (!host) return;
        const floors = Math.max(1, Math.ceil((eps.length + (eps.length % PER === 0 ? 1 : 0)) / PER));   // いっぱいなら次の階を建てておく
        let html = `<div class="tw-roof">${roofArt(en, ja)}</div>`;
        for (let f = floors - 1; f >= 0; f--) {
            const slots = [], doors = [];
            for (let k = 0; k < PER; k++) {
                const i = f * PER + k, w = eps[i];
                if (w) { slots.push({ kind: 'door' }); doors.push({ k, w, no: i + 1 }); }
                else slots.push({ kind: i === eps.length ? 'next' : 'window' });
            }
            html += `<div class="tw-floor">${floorArt(f, slots)}`;
            slots.forEach((sl, k) => {
                const cx = SLOT_X[k];
                if (sl.kind !== 'next') return;
                html += `<span class="tw-next" style="left:${f1((cx - 46) / FW * 100)}%;top:${f1((FLOOR_Y - 146) / FH * 100)}%;width:${f1(92 / FW * 100)}%;height:${f1(146 / FH * 100)}%"><span>つぎの<br>部屋</span></span>`;
            });
            doors.forEach(({ k, w, no }) => {
                const cx = SLOT_X[k], st = statusOf(w), src = doorSrc(w);
                const tag = st === 'soon' ? '<span class="tw-tag tw-tag--soon">近日</span>' : w === latest ? '<span class="tw-tag tw-tag--new">NEW</span>' : '';
                html += `<a class="tw-door tw-door--${st}" href="${screenUrl(w, true)}" aria-label="第${no}話「${esc(w.title)}」（${st === 'showing' ? '上映中' : '近日公開'}）"
                    style="left:${f1((cx - DOOR_S / 2) / FW * 100)}%;top:${f1((FLOOR_Y - DOOR_S * 0.93) / FH * 100)}%;width:${f1(DOOR_S / FW * 100)}%">
                    <span class="tw-door__pic">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : draftDoor(no)}</span>${tag}
                    <span class="tw-bub" aria-hidden="true"><small>第${no}話</small>${esc(w.title)}<i class="tw-st tw-st--${st}">${st === 'showing' ? '上映中' : (w.date ? esc(w.date) + ' 公開予定' : '近日')}</i></span>
                </a>
                <span class="tw-plate" style="left:${f1((cx + 50) / FW * 100)}%;top:${f1(72 / FH * 100)}%;width:${f1(28 / FW * 100)}%;height:${f1(17 / FH * 100)}%" aria-hidden="true"><b>${no}</b></span>`;
            });
            html += '</div>';
        }
        html += `<div class="tw-ground">${groundArt()}</div>`;
        host.innerHTML = html;

        // 空の雲：タワーの高さに合わせて左右に散らす
        const sky = $('#cs-sky');
        if (sky) {
            const r = rng(eps.length + 3), n = 3 + floors * 2;
            let c = '';
            for (let i = 0; i < n; i++) {
                const side = i % 2, top = 4 + (i + r() * 0.6) / n * 86, size = 120 + r() * 150;
                c += `<span class="tw-cloud" style="top:${f1(top)}%;${side ? 'right' : 'left'}:${f1(-4 + r() * 22)}%;width:${f1(size)}px">${cloud(r)}</span>`;
            }
            sky.innerHTML = c;
        }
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
