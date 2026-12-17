/* =====================================================================
   企画「ちゃんすシアター」（chance.js）
   <main data-cs="lobby">  … ロビー（シアターの回廊）projects/chance.html
   <main data-cs="screen"> … シアター（上映）projects/chance/screen.html?w=作品のid
   データは projects/chance/manifest.json（works・screens・channel）。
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

    // ------------------------------------------------------------ 番組：新しい順に THEATER 1 から
    const dkey = w => String((w && w.date) || '').replace(/[^0-9]/g, '');
    function program(data) {
        const works = (Array.isArray(data.works) ? data.works : []).filter(w => w && w.id && w.title)
            .map((w, n) => ({ w, n }))
            .sort((a, b) => {
                const da = dkey(a.w), db = dkey(b.w);
                if (!da !== !db) return da ? 1 : -1;              // 日付のない準備中が先頭
                return db.localeCompare(da) || b.n - a.n;
            }).map(x => x.w);
        const screens = Math.max(1, Math.min(12, parseInt(data.screens, 10) || 4));
        const slots = Array.from({ length: screens }, (_, i) => ({ no: i + 1, work: works[i] || null }));
        return { works, slots, past: works.slice(screens), screens };
    }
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
    //  ロビー：吹抜屋台の回廊（SVG）。奥行きは右斜め上に平行に伸びる
    // ================================================================
    function lobby(pg, data, project) {
        // 題・説明は projects/manifest.json から（仮称を変えたらここも変わる）
        if (project.title) { $$('[data-cs-title]').forEach(e => e.textContent = project.title); document.title = `${project.title} — FUKURYU`; }
        if (project.en) $$('[data-cs-en]').forEach(e => e.textContent = project.en);
        const ch = $('#cs-channel');
        if (ch) { if (data.channel) { ch.href = data.channel; ch.hidden = false; } else ch.hidden = true; }

        const host = $('#cs-hallway');
        const mq = matchMedia('(max-width: 760px)');
        const draw = () => { host.innerHTML = hallway(pg.slots, mq.matches); };
        draw();
        if (mq.addEventListener) mq.addEventListener('change', draw); else mq.addListener(draw);

        // 上映案内
        const board = $('#cs-schedule');
        if (board) board.innerHTML = pg.slots.map(s => {
            const w = s.work, st = statusOf(w);
            const inner = `<span class="cs-row__no"><small>THEATER</small>${s.no}</span>
                <span class="cs-row__t">${w ? esc(w.title) : '—'}${w && w.en ? `<small>${esc(w.en)}</small>` : ''}</span>
                <span class="cs-row__st cs-st--${st}">${st === 'showing' ? '上映中' : '準備中'}</span>
                <span class="cs-row__m">${w ? [w.date, w.place].filter(Boolean).map(esc).join('<br>') : ''}</span>`;
            return `<li>${w ? `<a class="cs-row" href="${screenUrl(w, true)}">${inner}</a>` : `<span class="cs-row is-empty">${inner}</span>`}</li>`;
        }).join('');
        const past = $('#cs-past');
        if (past && pg.past.length) {
            past.hidden = false;
            $('#cs-past-list').innerHTML = pg.past.map(w => `<li><a class="cs-pastw" href="${screenUrl(w, true)}">
                <span class="cs-pastw__im">${posterImg(w, '', false) || '<i>FUKURYU</i>'}</span>
                <span class="cs-pastw__t">${esc(w.title)}</span><span class="cs-pastw__m">${esc([w.date, w.place].filter(Boolean).join('　'))}</span></a></li>`).join('');
        }
    }

    function hallway(slots, compact) {
        const G = compact
            ? { u: 100, c: 0.48, s: 0.44, W: 1.05, H: 2.3, B: 2.6, E: 0.3, tail: 0.9, T: 0.12 }
            : { u: 100, c: 0.6, s: 0.35, W: 2.7, H: 2.6, B: 3.0, E: 1.1, tail: 2.4, T: 0.18 };
        const { u, c, s, W, H, B, E, T } = G;
        const n = slots.length, L = E + n * B + G.tail;
        const P = (x, y, z) => [+((x + z * c) * u).toFixed(1), +(-(y + z * s) * u).toFixed(1)];
        const poly = (pts, attrs) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" ${attrs}/>`;
        const WALL = `matrix(${c * u} ${-s * u} 0 ${u} 0 ${-H * u})`;   // 左の壁（z, 上からの深さ t）
        const FLOOR = `matrix(${u} 0 ${c * u} ${-s * u} 0 0)`;          // 床（x, z）
        const m = compact ? 10 : 24;
        const minX = -T * u - m, maxX = (W + T + L * c) * u + m, minY = -(H + L * s) * u - m, maxY = 0.16 * u + m;
        const wide = () => `transform="scale(1.22 1)"`;   // 壁の字は少し横に広げて読みやすく
        const fit = (t, max) => { t = String(t || ''); return t.length > max ? t.slice(0, max - 1) + '…' : t; };
        // 重厚な赤い扉（ボタン留めの革張り・真鍮の縁・丸窓・押し板）。a=0 が蝶番、a=dw が合わせ目
        const leaf = (dw, dh) => `
            <rect class="cs-leaf" width="${dw}" height="${dh}" fill="url(#cs-red)"/>
            <rect x=".045" y=".05" width="${(dw - 0.09).toFixed(3)}" height="${(dh - 0.24).toFixed(3)}" fill="url(#cs-tuft)"/>
            <rect class="cs-trim" x=".03" y=".035" width="${(dw - 0.06).toFixed(3)}" height="${(dh - 0.07).toFixed(3)}"/>
            <rect x=".03" y="${(dh - 0.17).toFixed(3)}" width="${(dw - 0.06).toFixed(3)}" height=".135" fill="url(#cs-brass)" opacity=".75"/>
            <circle class="cs-win" cx="${(dw / 2).toFixed(3)}" cy=".36" r=".085"/>
            <circle cx="${(dw / 2).toFixed(3)}" cy=".36" r=".085" fill="none" stroke="url(#cs-brass)" stroke-width=".028"/>
            <rect x="${(dw - 0.11).toFixed(3)}" y="${(dh * 0.4).toFixed(3)}" width=".04" height="${(dh * 0.3).toFixed(3)}" rx=".02" fill="url(#cs-brass)"/>
            <rect class="cs-leaf__shade" width="${dw}" height="${dh}"/>`;
        // 通路から一段奥まった扉口（アルコーブ）。壁の面 x=0 に口をあけ、奥 x=-D に扉の面
        const D = compact ? 0.17 : 0.2;
        const DOOR = `matrix(${c * u} ${-s * u} 0 ${u} ${-D * u} ${-H * u})`;   // 扉の面（z, 上からの深さ t）
        const alcove = (i, zs, img) => {
            const z0 = zs + 0.14, z1 = zs + 1.72, tOp = 0.8, yOp = H - tOp;     // 壁の口
            const fr = 0.09, tD = tOp + 0.12, dh = H - tD;                     // 扉の枠と扉の高さ
            const a0 = z0 + D / c + fr, a1 = z1 - fr, dw = (a1 - a0) / 2;   // 斜めから見て手前の壁に隠れない位置に扉
            const yD = H - tD;
            return `
                <clipPath id="cs-al${i}">${poly([P(0, 0, z0), P(0, 0, z1), P(0, yOp, z1), P(0, yOp, z0)], '')}</clipPath>
                <clipPath id="cs-dw${i}">${poly([P(-D, 0, a0), P(-D, 0, a1), P(-D, yD, a1), P(-D, yD, a0)], '')}</clipPath>
                <g clip-path="url(#cs-al${i})">
                    <g transform="${DOOR}">
                        <rect x="${z0 - 0.6}" y="0" width="${z1 - z0 + 1.2}" height="${H}" fill="#1d1415"/>
                        <ellipse class="cs-alc" cx="${(z0 + z1) / 2}" cy="${tOp + 0.05}" rx=".85" ry=".75" fill="url(#cs-wash)"/>
                        <rect x="${a0 - 0.05}" y="${tD - 0.07}" width="${a1 - a0 + 0.1}" height="${dh + 0.07}" fill="#120a0a"/>
                    </g>
                    <g clip-path="url(#cs-dw${i})"><g transform="${DOOR}">
                        <rect x="${a0}" y="${tD}" width="${a1 - a0}" height="${dh}" fill="#070404"/>
                        <rect class="cs-in" x="${a0}" y="${tD}" width="${a1 - a0}" height="${dh}" fill="url(#cs-inglow)"/>
                        ${img ? `<image class="cs-glimpse" href="${esc(img)}" x="${(a0 + a1) / 2 - 0.3}" y="${tD + 0.22}" width=".6" height=".34" preserveAspectRatio="xMidYMid slice"/>` : ''}
                        <g transform="translate(${a0} ${tD})"><g class="cs-door cs-door--l">${leaf(dw, dh)}</g></g>
                        <g transform="translate(${a1} ${tD}) scale(-1 1)"><g class="cs-door cs-door--r">${leaf(dw, dh)}</g></g>
                    </g></g>
                    <g transform="${DOOR}"><rect class="cs-dframe" x="${a0}" y="${tD}" width="${a1 - a0}" height="${dh}"/></g>
                    <g transform="${FLOOR}">
                        <rect x="${-D}" y="${z0}" width="${D}" height="${z1 - z0}" fill="url(#cs-carpet)"/>
                        <rect x="${-D}" y="${z0}" width="${D}" height="${z1 - z0}" fill="#000" fill-opacity=".4"/>
                        <ellipse class="cs-spill" cx="${-D / 2}" cy="${(a0 + a1) / 2}" rx=".9" ry=".8" fill="url(#cs-pool)"/>
                        <rect x="${-D}" y="${a0}" width=".035" height="${a1 - a0}" fill="url(#cs-brass)" opacity=".8"/>
                    </g>
                    ${poly([P(-D, 0, z1), P(0, 0, z1), P(0, yOp, z1), P(-D, yOp, z1)], 'fill="#140c0d"')}
                    ${poly([P(-D, yOp, z1), P(0, yOp, z1), P(0, yOp - 0.05, z1), P(-D, yOp - 0.05, z1)], 'fill="#0c0708"')}
                </g>
                <g transform="${WALL}"><path class="cs-arch" d="M${z0 - 0.04} ${H} V${tOp - 0.04} H${z1 + 0.04} V${H}"/></g>`;
        };

        let svg = `<svg class="cs-hw" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" role="img" aria-label="シアターの回廊。手前から THEATER 1 から ${n} まで並ぶ">
        <defs>
            <radialGradient id="cs-pool"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".7"/><stop offset=".55" stop-color="#ffb35c" stop-opacity=".16"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-wash"><stop offset="0" stop-color="#ffd59a" stop-opacity=".42"/><stop offset=".6" stop-color="#ffb35c" stop-opacity=".08"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <pattern id="cs-carpet" width=".5" height=".5" patternUnits="userSpaceOnUse">
                <rect width=".5" height=".5" fill="#2b0f15"/>
                <path d="M.25 .04 L.46 .25 L.25 .46 L.04 .25Z" fill="none" stroke="#4a1c24" stroke-width=".02"/>
                <circle cx=".25" cy=".25" r=".035" fill="#5a2630"/>
            </pattern>
            <linearGradient id="cs-fade" gradientUnits="userSpaceOnUse" x1="${P(W / 2, 0, L - G.tail - 0.6)[0]}" y1="${P(W / 2, H / 2, L - G.tail - 0.6)[1]}" x2="${P(W / 2, 0, L)[0]}" y2="${P(W / 2, H / 2, L)[1]}">
                <stop offset="0" stop-color="#0b090a" stop-opacity="0"/><stop offset="1" stop-color="#0b090a" stop-opacity=".97"/>
            </linearGradient>
            <filter id="cs-glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <linearGradient id="cs-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8e1b26"/><stop offset=".55" stop-color="#6c111b"/><stop offset="1" stop-color="#4a0a12"/></linearGradient>
            <linearGradient id="cs-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6630"/><stop offset=".5" stop-color="#e2bf78"/><stop offset="1" stop-color="#8a6630"/></linearGradient>
            <pattern id="cs-tuft" width=".13" height=".17" patternUnits="userSpaceOnUse">
                <path d="M0 .085 L.065 0 L.13 .085 L.065 .17Z" fill="none" stroke="#3a060c" stroke-width=".012"/>
                <path d="M0 .085 L.065 0 L.13 .085" fill="none" stroke="#a8323d" stroke-opacity=".35" stroke-width=".006" transform="translate(0 .008)"/>
                <circle cx=".065" cy="0" r=".012" fill="#d8b46c"/><circle cx="0" cy=".085" r=".012" fill="#d8b46c"/><circle cx=".13" cy=".085" r=".012" fill="#d8b46c"/><circle cx=".065" cy=".17" r=".012" fill="#d8b46c"/>
            </pattern>
            <radialGradient id="cs-inglow" cx=".5" cy=".78" r=".75"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".35" stop-color="#e0843c" stop-opacity=".85"/><stop offset="1" stop-color="#2a0806" stop-opacity=".95"/></radialGradient>
        </defs>`;

        // 床の厚み（手前の断面）・床・絨毯
        svg += poly([P(-T, 0, 0), P(W + T, 0, 0), P(W + T, -0.16, 0), P(-T, -0.16, 0)], 'fill="#140a0c"');
        svg += `<g transform="${FLOOR}">
            <rect x="0" y="0" width="${W}" height="${L}" fill="url(#cs-carpet)"/>
            <rect x="0" y="0" width="${W}" height="${L}" fill="#000" fill-opacity=".18"/>
            ${Array.from({ length: Math.floor(L / 0.45) }, (_, i) => `<circle cx=".12" cy="${(0.2 + i * 0.45).toFixed(2)}" r=".028" class="cs-led"/><circle cx="${W - 0.12}" cy="${(0.2 + i * 0.45).toFixed(2)}" r=".028" class="cs-led"/>`).join('')}
            <path d="M${W / 2 - 0.22} ${(E * 0.25).toFixed(2)} L${W / 2} ${(E * 0.25 + 0.2).toFixed(2)} L${W / 2 + 0.22} ${(E * 0.25).toFixed(2)}" class="cs-arrow"/>
            <path d="M${W / 2 - 0.22} ${(E * 0.25 + 0.22).toFixed(2)} L${W / 2} ${(E * 0.25 + 0.42).toFixed(2)} L${W / 2 + 0.22} ${(E * 0.25 + 0.22).toFixed(2)}" class="cs-arrow"/>
        </g>`;
        // 左の壁：上の切り口・手前の断面・壁面
        svg += poly([P(-T, H, 0), P(0, H, 0), P(0, H, L), P(-T, H, L)], 'fill="#3a2d2b"');
        svg += `<g transform="${WALL}">
            <rect x="0" y="0" width="${L}" height="${H}" fill="#2a1e1f"/>
            <rect x="0" y="${H - 0.16}" width="${L}" height=".16" fill="#170f10"/>
            <rect x="0" y="0" width="${L}" height=".08" fill="#2f2325"/>
        </g>`;

        // シアター
        slots.forEach((slot, i) => {
            const w = slot.work, st = statusOf(w), zs = E + i * B, zc = zs + B / 2;
            const lit = st !== 'empty';
            const img = w ? posterOf(w, false) : '';
            const label = w ? `THEATER ${slot.no}　${w.title}（${st === 'showing' ? '上映中' : '準備中'}）` : `THEATER ${slot.no}（準備中）`;
            const body = `
                <g transform="${FLOOR}"><ellipse class="cs-pool" cx=".95" cy="${(zs + 0.95).toFixed(2)}" rx="1.05" ry="1.25" fill="url(#cs-pool)"/></g>
                <g transform="${WALL}">
                    <rect x="${zs - 0.06}" y="0" width=".12" height="${H}" fill="#2e2224"/>
                    <ellipse class="cs-wash" cx="${zs + 0.95}" cy=".55" rx="${B * 0.42}" ry="1.05" fill="url(#cs-wash)"/>
                    <rect class="cs-sign" x="${zs + 0.28}" y=".26" width="1.34" height=".5" rx=".05"/>
                    <g transform="translate(${zs + 0.95} .575)"><text class="cs-sign__t" ${wide()} text-anchor="middle" font-size=".17" filter="url(#cs-glow)">THEATER ${slot.no}</text></g>
                    <rect class="cs-board" x="${zs + 1.84}" y=".4" width="1" height=".4" rx=".03"/>
                    <g transform="translate(${zs + 2.34} .58)"><text class="cs-board__t cs-st--${st}" ${wide()} text-anchor="middle" font-size=".13">${st === 'showing' ? '● 上映中' : '準備中'}</text></g>
                    <g transform="translate(${zs + 2.34} .73)"><text class="cs-board__s cs-st--${st}" ${wide()} text-anchor="middle" font-size=".075">${st === 'showing' ? 'NOW SHOWING' : 'COMING SOON'}</text></g>
                    <rect class="cs-frame" x="${zs + 1.82}" y="1" width="1.04" height=".64"/>
                    ${img ? `<image href="${esc(img)}" x="${zs + 1.86}" y="1.04" width=".96" height=".56" preserveAspectRatio="xMidYMid slice" class="cs-poster"/>`
                          : `<g transform="translate(${zs + 2.34} 1.36)"><text class="cs-poster__none" ${wide()} text-anchor="middle" font-size=".085">COMING SOON</text></g>`}
                    ${w ? `<g transform="translate(${zs + 2.34} 1.86)"><text class="cs-ptitle" ${wide()} text-anchor="middle" font-size=".115">${esc(fit(w.title, 13))}</text></g>` : ''}
                    <rect x="${zs}" y="0" width="${B}" height="${H}" fill="#000" fill-opacity="0"/>
                </g>
                ${alcove(i, zs, img)}`;
            svg += w
                ? `<a class="cs-th cs-th--${st}" href="${screenUrl(w, true)}" aria-label="${esc(label)}"><title>${esc(label)}</title>${body}</a>`
                : `<g class="cs-th cs-th--empty" aria-label="${esc(label)}">${body}</g>`;
            void lit; void zc;
        });
        // 奥の柱・突き当たり
        svg += `<g transform="${WALL}"><rect x="${E + n * B - 0.06}" y="0" width=".12" height="${H}" fill="#2e2224"/></g>`;
        svg += poly([P(0, 0, L), P(W, 0, L), P(W, H, L), P(0, H, L)], 'fill="#0d0a0b"');
        // 右の低い手すり壁（外側の面と天端）
        const ph = 0.3;
        svg += poly([P(W + T, 0, 0), P(W + T, 0, L), P(W + T, ph, L), P(W + T, ph, 0)], 'fill="#1c1415"');
        svg += poly([P(W, ph, 0), P(W + T, ph, 0), P(W + T, ph, L), P(W, ph, L)], 'fill="#3a2d2b"');
        svg += poly([P(W, 0, 0), P(W + T, 0, 0), P(W + T, ph, 0), P(W, ph, 0)], 'fill="#120c0d"');
        // 廊下の先は暗がりに
        const zA = L - G.tail - 0.6;
        svg += poly([P(-T, H + 0.05, zA), P(-T, H + 0.05, L + 0.2), P(W + T, -0.2, L + 0.2), P(W + T, -0.2, zA), P(-T, -0.2, zA)], 'fill="url(#cs-fade)"');
        return svg + '</svg>';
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
        const w = pg.works[idx], st = statusOf(w), no = idx + 1, inTheater = no <= pg.screens;
        const vid = ytId(w.youtube);
        const ptitle = project.title || 'ちゃんすシアター';
        document.title = `${w.title} — ${ptitle} — FUKURYU`;
        const md = document.querySelector('meta[name="description"]');
        if (md && w.desc) md.setAttribute('content', String(w.desc).slice(0, 110));
        const room = inTheater ? `THEATER ${no}` : 'ARCHIVE';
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
            <nav class="cs-pn" aria-label="ほかのシアター">
                ${prev ? `<a class="cs-pn__a" href="screen.html?w=${encodeURIComponent(prev.id)}"><small>← ${prev ? (idx <= pg.screens ? 'THEATER ' + idx : 'ARCHIVE') : ''}</small>${esc(prev.title)}</a>` : '<span></span>'}
                <a class="cs-pn__lobby" href="../chance.html">ロビーに戻る</a>
                ${next ? `<a class="cs-pn__a cs-pn__a--next" href="screen.html?w=${encodeURIComponent(next.id)}"><small>${idx + 2 <= pg.screens ? 'THEATER ' + (idx + 2) : 'ARCHIVE'} →</small>${esc(next.title)}</a>` : '<span></span>'}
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
