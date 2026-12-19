/* =====================================================================
   ちゃんすシアターの「ドアのタワー」の絵（tower.js）
   ロビー（projects/chance.html）とトップの企画層のカード（index.html）で同じ絵を使う。
   絵は朴蒼樹さんのテイスト：少し震えた黒い手描きの線（角ではみ出す）・べた塗り・マーカーの影。
   1話＝ドア1枚、3話で1階ぶん上に伸びる（1階の左から）。公開日の古い順に第1話から。
   ドアの絵（works[].door）はアーティストが描いた正方形の白い紙の絵。白い紙は乗算で壁に溶ける。
   話より先に届いたドア（manifest の doors）は、つぎの話の場所に「準備中」で並ぶ。
   使い方：ChanceTower.build({ data, root, link, en, ja }) → { html, floors, eps, stock, latest }
   ===================================================================== */
window.ChanceTower = (function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    function ytId(u) {
        u = String(u || '').trim();
        if (/^[\w-]{11}$/.test(u)) return u;
        const m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);
        return m ? m[1] : '';
    }
    const dkey = w => String((w && w.date) || '').replace(/[^0-9]/g, '');
    const statusOf = w => !w ? 'empty' : (w.status === 'soon' || !ytId(w.youtube)) ? 'soon' : 'showing';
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
    // 話より先に届いたドア（[{ src }] か ["src"]）
    const stockOf = data => (Array.isArray(data && data.doors) ? data.doors : []).map(d => typeof d === 'string' ? d : d && d.src).filter(Boolean);

    // タワーの HTML（屋上 → 上の階 → 1階 → 地面）。link: true ならドアは話のページへのリンク
    function build(o) {
        const data = o.data || {}, root = o.root || '', eps = episodes(data), stock = stockOf(data);
        const showing = eps.filter(w => statusOf(w) === 'showing'), latest = showing[showing.length - 1];
        const filled = eps.length + stock.length;
        const floors = Math.max(1, Math.ceil((filled + (filled % PER === 0 ? 1 : 0)) / PER));   // いっぱいなら次の階を建てておく
        const pos = (cx) => `left:${f1((cx - DOOR_S / 2) / FW * 100)}%;top:${f1((FLOOR_Y - DOOR_S * 0.93) / FH * 100)}%;width:${f1(DOOR_S / FW * 100)}%`;
        const plate = (cx, no) => `<span class="tw-plate" style="left:${f1((cx + 50) / FW * 100)}%;top:${f1(72 / FH * 100)}%;width:${f1(28 / FW * 100)}%;height:${f1(17 / FH * 100)}%" aria-hidden="true"><b>${no}</b></span>`;
        const pic = (src, no) => `<span class="tw-door__pic">${src ? `<img src="${esc(root + src)}" data-door alt="" loading="lazy">` : draftDoor(no)}</span>`;
        let html = `<div class="tw-roof">${roofArt(o.en || 'CHANSU THEATER', o.ja || 'ちゃんすシアター')}</div>`;
        let n = 0;
        for (let f = floors - 1; f >= 0; f--) {
            const slots = [], doors = [];
            for (let k = 0; k < PER; k++) {
                const i = f * PER + k;
                if (i < eps.length) { slots.push({ kind: 'door' }); doors.push({ k, no: i + 1, w: eps[i] }); }
                else if (i < filled) { slots.push({ kind: 'door' }); doors.push({ k, no: i + 1, src: stock[i - eps.length] }); }
                else slots.push({ kind: i === filled ? 'next' : 'window' });
            }
            html += `<div class="tw-floor">${floorArt(f, slots)}`;
            slots.forEach((sl, k) => {
                if (sl.kind !== 'next') return;
                const cx = SLOT_X[k];
                html += `<span class="tw-next" style="left:${f1((cx - 46) / FW * 100)}%;top:${f1((FLOOR_Y - 146) / FH * 100)}%;width:${f1(92 / FW * 100)}%;height:${f1(146 / FH * 100)}%"><span>つぎの<br>部屋</span></span>`;
            });
            doors.forEach(({ k, no, w, src }) => {
                const cx = SLOT_X[k], d = ` style="${pos(cx)};--i:${n++}"`;
                if (!w) {                                         // 届いたドア（まだ話がない）
                    html += `<span class="tw-door tw-door--stock"${d}>${pic(src, no)}<span class="tw-tag tw-tag--soon">準備中</span>
                        ${o.link ? `<span class="tw-bub" aria-hidden="true"><small>第${no}話</small>準備中<i class="tw-st tw-st--soon">ドアはできました</i></span>` : ''}</span>${plate(cx, no)}`;
                    return;
                }
                const st = statusOf(w);
                const tag = st === 'soon' ? '<span class="tw-tag tw-tag--soon">近日</span>' : w === latest ? '<span class="tw-tag tw-tag--new">NEW</span>' : '';
                html += o.link
                    ? `<a class="tw-door tw-door--${st}" href="${esc(o.href ? o.href(w) : '#')}" data-w="${esc(w.id)}" aria-label="第${no}話「${esc(w.title)}」（${st === 'showing' ? '上映中' : '近日公開'}）"${d}>
                        ${pic(w.door, no)}${tag}
                        <span class="tw-bub" aria-hidden="true"><small>第${no}話</small>${esc(w.title)}<i class="tw-st tw-st--${st}">${st === 'showing' ? '上映中' : (w.date ? esc(w.date) + ' 公開予定' : '近日')}</i></span>
                    </a>${plate(cx, no)}`
                    : `<span class="tw-door tw-door--${st}"${d}>${pic(w.door, no)}${tag}</span>${plate(cx, no)}`;
            });
            html += '</div>';
        }
        html += `<div class="tw-ground">${groundArt()}</div>`;
        return { html, floors, eps, stock, latest };
    }
    // 空の雲（タワーの高さに合わせて左右に散らす）
    function clouds(seed, count, minPx = 120, spread = 150) {
        const r = rng(seed);
        let c = '';
        for (let i = 0; i < count; i++) {
            const side = i % 2, top = 4 + (i + r() * 0.6) / count * 86, size = minPx + r() * spread;
            c += `<span class="tw-cloud" style="top:${f1(top)}%;${side ? 'right' : 'left'}:${f1(-4 + r() * 22)}%;width:${f1(size)}px">${cloud(r)}</span>`;
        }
        return c;
    }
    // ドアの絵の白い紙を透明に（img[data-door]）。
    // ふだんは乗算で壁に溶かしているが、ドアが動く（押す・跳ねる）あいだは乗算が効かなくなるブラウザがあり、
    // 白い四角が見えてしまう。そこで白いところを透き通らせた絵を作って差し替える（線や色はそのまま）
    const clean = new Map();
    function paperless(src) {
        if (clean.has(src)) return clean.get(src);
        const job = new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => {
                try {
                    const k = Math.min(1, 720 / Math.max(im.naturalWidth, im.naturalHeight));
                    const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
                    const c = document.createElement('canvas'); c.width = w; c.height = h;
                    const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
                    const d = g.getImageData(0, 0, w, h), p = d.data;
                    for (let i = 0; i < p.length; i += 4) {
                        const r = p[i], gg = p[i + 1], b = p[i + 2];
                        const a = 1 - Math.min(r, gg, b) / 255;            // 白からどれだけ離れているか
                        if (a <= 0.03) { p[i + 3] = 0; continue; }          // 紙（ほぼ白）は透明
                        // 白い紙の上に重ねたときに同じ色になるよう、色を濃くして透明度をつける
                        p[i] = Math.round(255 - (255 - r) / a); p[i + 1] = Math.round(255 - (255 - gg) / a); p[i + 2] = Math.round(255 - (255 - b) / a);
                        p[i + 3] = Math.round(255 * Math.min(1, (a - 0.03) / 0.97));
                    }
                    g.putImageData(d, 0, 0);
                    c.toBlob(bl => bl ? res(URL.createObjectURL(bl)) : rej(), 'image/png');
                } catch (e) { rej(e); }
            };
            im.onerror = rej;
            im.src = src;
        });
        job.catch(() => clean.delete(src));
        clean.set(src, job);
        return job;
    }
    function clearPaper(scope) {
        (scope || document).querySelectorAll('img[data-door]').forEach(img => {
            const src = img.getAttribute('src');
            if (!src || src.startsWith('blob:')) return;
            paperless(src).then(u => { if (img.getAttribute('src') === src) { img.src = u; img.classList.add('is-clear'); } }, () => {});
        });
    }
    return { build, clouds, clearPaper, episodes, statusOf, stockOf, draftDoor, ytId, PER };
})();
