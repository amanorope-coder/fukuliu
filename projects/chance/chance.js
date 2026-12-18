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
    //  ロビー：映画館のサイトの形（上映作品・上映スケジュール・料金・当館について）と、
    //  ホワイエ（扉の並ぶ回廊）の絵
    // ================================================================
    const YOUBI = '日月火水木金土';
    const jpToday = () => { const d = new Date(); return `${d.getMonth() + 1}月${d.getDate()}日（${YOUBI[d.getDay()]}）`; };
    function withYoubi(str) {
        const m = String(str || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
        if (!m) return esc(str);
        const d = new Date(+m[1], +m[2] - 1, +m[3]);
        return `${m[1]}.${m[2].padStart(2, '0')}.${m[3].padStart(2, '0')}（${YOUBI[d.getDay()]}）`;
    }

    function lobby(pg, data, project) {
        // 題は projects/manifest.json から（仮称を変えたらここも変わる）
        if (project.title) { $$('[data-cs-title]').forEach(e => e.textContent = project.title); document.title = `${project.title} — FUKURYU`; }
        if (project.en) $$('[data-cs-en]').forEach(e => e.textContent = project.en);
        const ch = $('#cs-channel');
        if (ch) { if (data.channel) { ch.href = data.channel; ch.hidden = false; } else ch.hidden = true; }

        const host = $('#cs-hallway');
        if (host) host.innerHTML = hallway(pg.slots, project.en || 'CHANSU THEATER', project.title || 'ちゃんすシアター');

        const used = pg.slots.filter(s => s.work);
        const showing = used.filter(s => statusOf(s.work) === 'showing');
        const soon = used.filter(s => statusOf(s.work) === 'soon');
        $$('[data-cs-today]').forEach(e => e.textContent = jpToday());
        const cnt = $('#cs-count');
        if (cnt) cnt.textContent = showing.length ? `${showing.length}作品` : 'なし';

        // 上映作品（上映中／近日上映）
        const films = $('#cs-films'), tabs = $$('[data-cs-tab]');
        const card = s => {
            const w = s.work, st = statusOf(w);
            const when = st === 'showing' ? (w.date ? `${withYoubi(w.date)} より上映` : '上映中') : (w.date ? `${withYoubi(w.date)} 公開予定` : '近日上映');
            const meta = [w.place, w.duration ? `上映時間 ${w.duration}` : ''].filter(Boolean).map(esc).join('<br>');
            return `<li><a class="cs-film" href="${screenUrl(w, true)}">
                <span class="cs-film__poster">${posterImg(w, '', true) || `<span class="cs-film__blank">${esc(w.title)}</span>`}<span class="cs-film__room">THEATER <b>${s.no}</b></span></span>
                <span class="cs-film__when">${when}</span>
                <span class="cs-film__t">${esc(w.title)}</span>
                ${w.en ? `<span class="cs-film__en">${esc(w.en)}</span>` : ''}
                ${meta ? `<span class="cs-film__m">${meta}</span>` : ''}
            </a></li>`;
        };
        const lists = { showing, soon };
        tabs.forEach(t => { const b = t.querySelector('b'); if (b) b.textContent = lists[t.dataset.csTab].length; });
        const show = (k, focus) => {
            tabs.forEach(t => { const on = t.dataset.csTab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
            if (!films) return;
            const list = lists[k];
            films.innerHTML = list.length ? list.map(card).join('')
                : `<li class="cs-films__none">${!used.length ? 'ただいま開館の準備中です。最初の作品の上映をお待ちください。'
                    : k === 'showing' ? 'いま上映中の作品はありません。「近日上映」から次の作品を見られます。' : '近日上映の作品はまだありません。'}</li>`;
        };
        tabs.forEach((t, i) => {
            t.addEventListener('click', () => show(t.dataset.csTab));
            t.addEventListener('keydown', e => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                show(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.csTab, true);
            });
        });
        show(showing.length || !soon.length ? 'showing' : 'soon');

        // 本日の上映スケジュール
        const sched = $('#cs-sched');
        if (sched) sched.innerHTML = pg.slots.map(s => {
            const w = s.work, st = statusOf(w);
            const t = w ? `<span class="cs-sl__t">${esc(w.title)}${w.duration ? `<small>上映時間 ${esc(w.duration)}</small>` : ''}</span>` : '<span class="cs-sl__t cs-sl__t--none">準備中</span>';
            const time = st === 'showing' ? '<span class="cs-sl__time"><b>0:00</b><small>（−24:00）</small></span>' : '<span class="cs-sl__time cs-sl__time--none">—</span>';
            const act = st === 'showing' ? `<a class="cs-sl__go" href="${screenUrl(w, true)}">入場する</a>`
                : w ? `<a class="cs-sl__go cs-sl__go--soon" href="${screenUrl(w, true)}">作品を見る</a>` : '<span class="cs-sl__go cs-sl__go--off">準備中</span>';
            return `<li class="cs-sl cs-sl--${st}"><span class="cs-sl__no">THEATER<b>${s.no}</b></span>${t}${time}<span class="cs-sl__st">${st === 'showing' ? '予約不要' : ''}</span>${act}</li>`;
        }).join('');

        // 過去の上映
        const past = $('#cs-past');
        if (past && pg.past.length) {
            past.hidden = false;
            const nav = $('[data-cs-nav="past"]');
            if (nav) nav.hidden = false;
            $('#cs-past-list').innerHTML = pg.past.map(w => `<li><a class="cs-pastw" href="${screenUrl(w, true)}">
                <span class="cs-pastw__im">${posterImg(w, '', false) || '<i>FUKURYU</i>'}</span>
                <span class="cs-pastw__t">${esc(w.title)}</span><span class="cs-pastw__m">${esc([w.date, w.place].filter(Boolean).join('　'))}</span></a></li>`).join('');
        }
    }

    // ================================================================
    //  ホワイエの絵（吹抜屋台：屋根も手前の壁もなく、斜め上から見下ろす）
    //  回廊は奥へまっすぐ。左右に2つずつ、扉のある壁が回廊に対して斜めに立ち、入口の方を向く
    //  座標：x 回廊の幅方向（左の壁が 0）、y 高さ、z 奥行き（入口が 0）
    // ================================================================
    function hallway(slots, en, ja) {
        const u = 100, c = 0.3, s = 0.46;                 // 奥行きの向き（右へ c、上へ s）
        const H = 2.7, W = 5.0, T = 0.18;                  // 壁の高さ・回廊の幅・壁の厚み
        // 扉の壁の向き（回廊からの角度）。この見下ろしでは右の壁が浅く見えるので、右はすこし大きく振る
        const ang = d => { const r = d * Math.PI / 180; return [Math.sin(r), Math.cos(r)]; };
        const [SN, CS] = ang(48), [SNR, CSR] = ang(64);
        const Fw = 2.5, X = Fw * SN, Zf = Fw * CS, XR = Fw * SNR, ZfR = Fw * CSR, RET = 0.9;   // 扉の壁の幅・張り出し・奥行き
        const E = 1.2, B = 4.3, OFF = 1.7;                 // 入口の余白・左右1組の間隔・右の扉のずらし
        const pairs = Math.max(1, Math.ceil(slots.length / 2));
        const L = E + pairs * B + 1.4;
        const P = (x, y, z) => [+((x + z * c) * u).toFixed(1), +(-(y + z * s) * u).toFixed(1)];
        const poly = (a, attrs) => `<polygon points="${a.map(p => P(p[0], p[1], p[2]).join(',')).join(' ')}" ${attrs}/>`;
        const FLOOR = `matrix(${u} 0 ${c * u} ${-s * u} 0 0)`;   // 床（x, z）
        // 立っている面：o は左上の点、d は横の向き。面の中の座標は（左からの距離, 上からの深さ）
        const plane = (o, d) => { const q = P(o[0], o[1], o[2]); return `matrix(${((d[0] + d[2] * c) * u).toFixed(2)} ${(-d[2] * s * u).toFixed(2)} 0 ${u} ${q[0]} ${q[1]})`; };
        const fit = (t, max) => { t = String(t || ''); return t.length > max ? t.slice(0, max - 1) + '…' : t; };
        const f2 = v => +v.toFixed(3);
        const m = 18;
        const minX = -T * u - m, maxX = (W + T + L * c) * u + m, minY = -(H + L * s) * u - m, maxY = 0.16 * u + m;

        let svg = `<svg class="cs-hw" viewBox="${minX} ${minY} ${f2(maxX - minX)} ${f2(maxY - minY)}" role="img" aria-label="ホワイエ。回廊の左右にシアターの扉が並ぶ（手前の左が THEATER 1）">
        <defs>
            <radialGradient id="cs-pool"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".62"/><stop offset=".55" stop-color="#ffb35c" stop-opacity=".14"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-wash"><stop offset="0" stop-color="#ffd59a" stop-opacity=".4"/><stop offset=".6" stop-color="#ffb35c" stop-opacity=".07"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-endglow" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".3"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
            <pattern id="cs-carpet" width=".5" height=".5" patternUnits="userSpaceOnUse">
                <rect width=".5" height=".5" fill="#2b0f15"/>
                <path d="M.25 .04 L.46 .25 L.25 .46 L.04 .25Z" fill="none" stroke="#4a1c24" stroke-width=".02"/>
                <circle cx=".25" cy=".25" r=".035" fill="#5a2630"/>
            </pattern>
            <pattern id="cs-runner" width=".4" height=".4" patternUnits="userSpaceOnUse">
                <rect width=".4" height=".4" fill="#5c1622"/>
                <path d="M0 .2 L.2 0 L.4 .2 L.2 .4Z" fill="none" stroke="#7a2632" stroke-width=".018"/>
                <circle cx=".2" cy=".2" r=".03" fill="#b0803e" fill-opacity=".55"/>
            </pattern>
            <pattern id="cs-panel" width=".26" height="4" patternUnits="userSpaceOnUse">
                <rect width=".012" height="4" fill="#000" fill-opacity=".22"/><rect x=".012" width=".008" height="4" fill="#fff" fill-opacity=".035"/>
            </pattern>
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

        // 重厚な赤い扉（ボタン留めの革張り・真鍮の縁・丸窓・押し板）。a=0 が蝶番
        const leaf = (dw, dh) => `
            <rect class="cs-leaf" width="${dw}" height="${dh}" fill="url(#cs-red)"/>
            <rect x=".045" y=".05" width="${f2(dw - 0.09)}" height="${f2(dh - 0.24)}" fill="url(#cs-tuft)"/>
            <rect class="cs-trim" x=".03" y=".035" width="${f2(dw - 0.06)}" height="${f2(dh - 0.07)}"/>
            <rect x=".03" y="${f2(dh - 0.17)}" width="${f2(dw - 0.06)}" height=".135" fill="url(#cs-brass)" opacity=".75"/>
            <circle class="cs-win" cx="${f2(dw / 2)}" cy=".36" r=".085"/>
            <circle cx="${f2(dw / 2)}" cy=".36" r=".085" fill="none" stroke="url(#cs-brass)" stroke-width=".028"/>
            <rect x="${f2(dw - 0.11)}" y="${f2(dh * 0.4)}" width=".04" height="${f2(dh * 0.3)}" rx=".02" fill="url(#cs-brass)"/>
            <rect class="cs-leaf__shade" width="${dw}" height="${dh}"/>`;
        // 電球：1列ずつ1つの path にまとめる（要素を増やしすぎると描画が重くなる）
        const bulbs = (x0, x1, y, step) => { let d = ''; for (let x = x0; x <= x1 + 1e-6; x += step) d += `M${f2(x - 0.024)} ${y}a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0`; return `<path class="cs-bulb" d="${d}"/>`; };

        // 扉の壁（シアターの入口）
        const fac = slots.map((slot, i) => {
            const left = i % 2 === 0, p = Math.floor(i / 2);
            if (left) {
                const za = E + p * B;
                return { slot, i, left, zmin: za, o: [0, H, za], d: [SN, 0, CS], n: [CS, 0, -SN],
                    cap: [[0, H, za], [X, H, za + Zf], [0, H, za + Zf + RET]] };
            }
            const zr = E + p * B + OFF;
            return { slot, i, left, zmin: zr, zr, o: [W - XR, H, zr + ZfR], d: [SNR, 0, -CSR], n: [-CSR, 0, -SNR],
                cap: [[W, H, zr], [W - XR, H, zr + ZfR], [W, H, zr + ZfR + RET]] };
        });
        const facade = f => {
            const w = f.slot.work, st = statusOf(w), no = f.slot.no, i = f.i;
            const kx = f.d[0] + f.d[2] * c, wf = Math.min(1.55, 0.98 / kx);
            const tx = (a, t, str, size, cls) => `<g transform="translate(${f2(a)} ${f2(t)}) scale(${f2(wf)} 1)"><text class="${cls}" text-anchor="middle" font-size="${size}">${str}</text></g>`;
            const img = w ? posterOf(w, false) : '';
            const a0 = 0.24, a1 = 1.44, tD = 0.86, dw = (a1 - a0) / 2, dh = H - tD;
            const pa = 1.62, pw = 0.66, pc = pa + pw / 2;
            return `<g transform="${plane(f.o, f.d)}">
                <rect class="cs-fac cs-fac--${f.left ? 'l' : 'r'}" width="${Fw}" height="${H}"/>
                <rect width="${Fw}" height="${H}" fill="url(#cs-panel)"/>
                <ellipse class="cs-wash" cx="${Fw * 0.42}" cy=".3" rx="1.5" ry="1.3" fill="url(#cs-wash)"/>
                <rect width="${Fw}" height=".08" fill="#140b0c"/>
                <rect y="${f2(H - 0.1)}" width="${Fw}" height=".1" fill="#120a0b"/>
                <rect class="cs-sign" x=".16" y=".17" width="${f2(Fw - 0.32)}" height=".45" rx=".03"/>
                ${bulbs(0.26, Fw - 0.26, 0.225, 0.137)}${bulbs(0.26, Fw - 0.26, 0.565, 0.137)}
                ${tx(Fw / 2, 0.47, `THEATER ${no}`, 0.19, 'cs-sign__t')}
                <rect x="${f2(a0 - 0.07)}" y="${f2(tD - 0.08)}" width="${f2(a1 - a0 + 0.14)}" height="${f2(dh + 0.08)}" fill="#0f0808"/>
                <clipPath id="cs-dw${i}"><rect x="${a0}" y="${tD}" width="${f2(a1 - a0)}" height="${f2(dh)}"/></clipPath>
                <g clip-path="url(#cs-dw${i})">
                    <rect x="${a0}" y="${tD}" width="${f2(a1 - a0)}" height="${f2(dh)}" fill="#070404"/>
                    <rect class="cs-in" x="${a0}" y="${tD}" width="${f2(a1 - a0)}" height="${f2(dh)}" fill="url(#cs-inglow)"/>
                    ${img ? `<image class="cs-glimpse" href="${esc(img)}" x="${f2((a0 + a1) / 2 - 0.3)}" y="${f2(tD + 0.22)}" width=".6" height=".34" preserveAspectRatio="xMidYMid slice"/>` : ''}
                    <g transform="translate(${a0} ${tD})"><g class="cs-door">${leaf(f2(dw), f2(dh))}</g></g>
                    <g transform="translate(${a1} ${tD}) scale(-1 1)"><g class="cs-door">${leaf(f2(dw), f2(dh))}</g></g>
                </g>
                <rect class="cs-dframe" x="${a0}" y="${tD}" width="${f2(a1 - a0)}" height="${f2(dh)}"/>
                <rect x="${pa}" y=".86" width="${pw}" height=".03" fill="#ffd48a" opacity=".5"/>
                <rect class="cs-frame" x="${pa}" y=".92" width="${pw}" height=".9"/>
                ${img ? `<image href="${esc(img)}" x="${f2(pa + 0.04)}" y=".96" width="${f2(pw - 0.08)}" height=".82" preserveAspectRatio="xMidYMid slice" class="cs-poster"/>`
                      : `${tx(pc, 1.34, 'COMING', 0.075, 'cs-poster__none')}${tx(pc, 1.46, 'SOON', 0.075, 'cs-poster__none')}`}
                <rect class="cs-board" x="${pa}" y="1.92" width="${pw}" height=".22" rx=".02"/>
                ${tx(pc, 2.065, st === 'showing' ? '● 上映中' : '準備中', 0.085, `cs-board__t cs-st--${st}`)}
                ${w ? tx(pc, 2.34, esc(fit(w.title, 8)), 0.075, 'cs-ptitle') : ''}
            </g>`;
        };
        const block = f => {
            const w = f.slot.work, st = statusOf(w), no = f.slot.no;
            const mid = [f.o[0] + f.d[0] * Fw / 2, f.o[2] + f.d[2] * Fw / 2];
            const pool = `<g transform="${FLOOR}"><ellipse class="cs-pool" cx="${f2(mid[0] + f.n[0] * 0.9)}" cy="${f2(mid[1] + f.n[2] * 0.9)}" rx="1.25" ry="1.05" fill="url(#cs-pool)"/></g>`;
            let solid = '';
            if (!f.left) {   // 右の入口の外側の面（手前の壁の線）と、その天端・小口
                const z1 = f.zr, z2 = f.zr + ZfR + RET;
                solid += poly([[W + T, 0, z1], [W + T, 0, z2], [W + T, H, z2], [W + T, H, z1]], 'fill="#1a1213"');
                solid += poly([[W, 0, z1], [W + T, 0, z1], [W + T, H, z1], [W, H, z1]], 'fill="#120c0d"');
                solid += poly([[W, H, z1], [W + T, H, z1], [W + T, H, z2], [W, H, z2]], 'fill="#3a2d2b"');
            }
            solid += poly(f.cap, 'fill="#3d302d"');
            const label = w ? `THEATER ${no}　${w.title}（${st === 'showing' ? '上映中' : '準備中'}）` : `THEATER ${no}（準備中）`;
            const body = pool + solid + facade(f);
            return w
                ? `<a class="cs-th cs-th--${st}" href="${screenUrl(w, true)}" aria-label="${esc(label)}"><title>${esc(label)}</title>${body}</a>`
                : `<g class="cs-th cs-th--empty" role="img" aria-label="${esc(label)}">${body}</g>`;
        };

        // 床（絨毯・中央の通路・足元の灯り）と手前の断面
        svg += poly([[-T, 0, 0], [W + T, 0, 0], [W + T, -0.16, 0], [-T, -0.16, 0]], 'fill="#140a0c"');
        const rx0 = W / 2 - 0.8;
        svg += `<g transform="${FLOOR}">
            <rect x="0" y="0" width="${W}" height="${L}" fill="url(#cs-carpet)"/>
            <rect x="0" y="0" width="${W}" height="${L}" fill="#000" fill-opacity=".22"/>
            <rect x="${rx0}" y="0" width="1.6" height="${L}" fill="url(#cs-runner)"/>
            <rect x="${rx0}" y="0" width=".035" height="${L}" fill="url(#cs-brass)" opacity=".7"/>
            <rect x="${f2(rx0 + 1.565)}" y="0" width=".035" height="${L}" fill="url(#cs-brass)" opacity=".7"/>
            ${Array.from({ length: Math.floor(L / 0.55) }, (_, k) => { const z = f2(0.3 + k * 0.55); return `<circle cx="${f2(rx0 - 0.1)}" cy="${z}" r=".026" class="cs-led"/><circle cx="${f2(rx0 + 1.7)}" cy="${z}" r=".026" class="cs-led"/>`; }).join('')}
            <rect x="0" y="0" width="${W}" height=".05" fill="url(#cs-brass)" opacity=".6"/>
        </g>`;
        // 突き当たり：看板
        const sx = W / 2 - 1.6, sw = 3.2;
        svg += `<g transform="${plane([0, H, L], [1, 0, 0])}">
            <rect width="${W}" height="${H}" fill="#211617"/>
            <rect width="${W}" height="${H}" fill="url(#cs-panel)"/>
            <ellipse cx="${W / 2}" cy="1.25" rx="2.4" ry="1.15" fill="url(#cs-endglow)"/>
            <rect x="${sx}" y=".42" width="${sw}" height=".86" rx=".04" fill="#0d0708" stroke="#a8823f" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
            ${bulbs(sx + 0.1, sx + sw - 0.1, 0.49, 0.152)}${bulbs(sx + 0.1, sx + sw - 0.1, 1.21, 0.152)}
            <text class="cs-end__t" x="${W / 2}" y=".93" text-anchor="middle" font-size=".29" filter="url(#cs-glow)">${esc(en)}</text>
            <text class="cs-end__s" x="${W / 2}" y="1.12" text-anchor="middle" font-size=".12">${esc(ja)}</text>
            <rect y="${f2(H - 0.1)}" width="${W}" height=".1" fill="#120a0b"/>
        </g>`;
        // 左の壁（奥まで）・天端・手前の断面
        svg += `<g transform="${plane([0, H, 0], [0, 0, 1])}">
            <rect width="${L}" height="${H}" fill="#2a1e1f"/>
            <rect width="${L}" height="${H}" fill="url(#cs-panel)"/>
            <rect y="${f2(H - 0.12)}" width="${L}" height=".12" fill="#170f10"/>
            <rect width="${L}" height=".08" fill="#2f2325"/>
        </g>`;
        svg += poly([[-T, H, 0], [0, H, 0], [0, H, L], [-T, H, L]], 'fill="#3a2d2b"');
        // 扉の壁：奥から手前へ順に（手前のものが奥のものに重なる）
        fac.slice().sort((a, b) => b.zmin - a.zmin).forEach(f => { svg += block(f); });
        // 右の低い壁（手前の壁は切り取って低く）：入口の壁のないところだけ
        const ph = 0.34, gaps = [];
        let z0 = 0;
        fac.filter(f => !f.left).sort((a, b) => a.zr - b.zr).forEach(f => { gaps.push([z0, f.zr]); z0 = f.zr + ZfR + RET; });
        gaps.push([z0, L]);
        gaps.filter(g => g[1] - g[0] > 0.01).forEach(([a, b]) => {
            svg += poly([[W + T, 0, a], [W + T, 0, b], [W + T, ph, b], [W + T, ph, a]], 'fill="#1c1415"');
            svg += poly([[W, ph, a], [W + T, ph, a], [W + T, ph, b], [W, ph, b]], 'fill="#3a2d2b"');
            svg += poly([[W, 0, a], [W + T, 0, a], [W + T, ph, a], [W, ph, a]], 'fill="#120c0d"');
        });
        svg += poly([[-T, 0, 0], [0, 0, 0], [0, H, 0], [-T, H, 0]], 'fill="#120c0d"');
        // 入口のポール（ロープは外してある＝どうぞお入りください）
        const zP = 0.35, xa = W / 2 - 0.55, xb = W / 2 + 0.55, hp = 0.95;
        const post = x => {
            const b = P(x, 0, zP), t = P(x, hp, zP);
            return `<g transform="${FLOOR}"><ellipse cx="${x}" cy="${zP}" rx=".13" ry=".13" fill="#5a4426"/></g>
                <line x1="${b[0]}" y1="${b[1]}" x2="${t[0]}" y2="${t[1]}" stroke="url(#cs-brass)" stroke-width="4.5"/>
                <circle cx="${t[0]}" cy="${t[1]}" r="5" fill="#e2bf78"/>`;
        };
        const ta = P(xa, hp - 0.06, zP), fl = P(xa + 0.28, 0.02, zP - 0.18);
        svg += post(xa) + post(xb) + `<path class="cs-rope" d="M${ta[0]} ${ta[1]} C ${ta[0] + 4} ${ta[1] + 40}, ${fl[0] - 6} ${fl[1] - 6}, ${fl[0]} ${fl[1]}"/>`;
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
