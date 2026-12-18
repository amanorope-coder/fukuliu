/* =====================================================================
   企画「ちゃんすシアター」（chance.js）
   <main data-cs="lobby">  … ロビー（ホワイエの回廊）projects/chance.html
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

    // ------------------------------------------------------------ 番組：新しい順に SCREEN 1 から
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
    //  ホワイエ（回廊）を歩く絵。ページをスクロールすると回廊を右斜め上へ奥まで進み、
    //  奥まで行くとそのままページの続きへ
    // ================================================================
    const YOUBI = '日月火水木金土';
    const jpToday = () => { const d = new Date(); return `${d.getMonth() + 1}月${d.getDate()}日（${YOUBI[d.getDay()]}）`; };
    function withYoubi(str) {
        const m = String(str || '').match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
        if (!m) return esc(str);
        const d = new Date(+m[1], +m[2] - 1, +m[3]);
        return `${m[1]}.${m[2].padStart(2, '0')}.${m[3].padStart(2, '0')}（${YOUBI[d.getDay()]}）`;
    }
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function lobby(pg, data, project) {
        // 題は projects/manifest.json から（仮称を変えたらここも変わる）
        if (project.title) { $$('[data-cs-title]').forEach(e => e.textContent = project.title); document.title = `${project.title} — FUKURYU`; }
        if (project.en) $$('[data-cs-en]').forEach(e => e.textContent = project.en);
        const ch = $('#cs-channel');
        if (ch) { if (data.channel) { ch.href = data.channel; ch.hidden = false; } else ch.hidden = true; }

        walk(pg, project.en || 'CHANSU THEATER', project.title || 'ちゃんすシアター');

        const used = pg.slots.filter(s => s.work);
        const showing = used.filter(s => statusOf(s.work) === 'showing');
        const soon = used.filter(s => statusOf(s.work) === 'soon');
        $$('[data-cs-today]').forEach(e => e.textContent = jpToday());
        const cnt = $('#cs-count');
        if (cnt) cnt.textContent = showing.length ? `${showing.length}作品` : 'なし';
        const scr = $('#cs-screens');
        if (scr) scr.textContent = `${pg.screens}スクリーン（全席自由）`;

        // 上映作品（上映中／近日上映）
        const films = $('#cs-films'), tabs = $$('[data-cs-tab]');
        const card = s => {
            const w = s.work, st = statusOf(w);
            const when = st === 'showing' ? (w.date ? `${withYoubi(w.date)} より上映` : '上映中') : (w.date ? `${withYoubi(w.date)} 公開予定` : '近日上映');
            const meta = [w.place, w.duration ? `上映時間 ${w.duration}` : ''].filter(Boolean).map(esc).join('<br>');
            return `<li><a class="cs-film" href="${screenUrl(w, true)}">
                <span class="cs-film__poster">${posterImg(w, '', true) || `<span class="cs-film__blank">${esc(w.title)}</span>`}<span class="cs-film__room">SCREEN <b>${s.no}</b></span></span>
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
            return `<li class="cs-sl cs-sl--${st}"><span class="cs-sl__no">SCREEN<b>${s.no}</b></span>${t}${time}<span class="cs-sl__st">${st === 'showing' ? '予約不要' : ''}</span>${act}</li>`;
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

    // ------------------------------------------------------------ 回廊を歩く（スクロールで奥へ）
    //  <section id="cs-walk"> の中の .cs-walk__stage が画面に貼りつき、そのあいだのスクロールで
    //  カメラが回廊に沿って右斜め上へ進む。奥まで進むと貼りつきが外れて、ページの続きへ。
    function walk(pg, en, ja) {
        const sec = $('#cs-walk'), stage = sec && $('.cs-walk__stage', sec), cam = $('#cs-hallway');
        if (!sec || !stage || !cam) return;
        const hud = $('.cs-hud', stage), hint = $('.cs-hud__hint', stage);
        let M = null, svg = null, top = 0, stageW = 0, stageH = 0, runway = 0, narrow = false, lastW = 0, lastH = 0, raf = 0, curNo = 0;

        // フロア案内（SCREEN 1・2…）と、いま前にいるスクリーンの案内
        const mapEl = $('.cs-hud__map', stage), nowEl = $('.cs-hud__now', stage);
        if (mapEl) mapEl.innerHTML = pg.slots.map(s => `<li><button type="button" data-no="${s.no}" class="cs-st--${statusOf(s.work)}"><i></i>SCREEN ${s.no}</button></li>`).join('');
        const setNow = no => {
            if (no === curNo || !nowEl) return;
            curNo = no;
            const s = pg.slots[no - 1], w = s && s.work, st = statusOf(w);
            nowEl.innerHTML = `<span class="cs-hud__no">SCREEN <b>${no}</b></span>
                <span class="cs-hud__t">${w ? esc(w.title) : '準備中'}${w && w.en ? `<small>${esc(w.en)}</small>` : ''}</span>
                <span class="cs-hud__st cs-st--${st}">${st === 'showing' ? '上映中' : st === 'soon' ? '近日上映' : 'まだ上映作品はありません'}</span>
                ${w ? `<a class="cs-hud__go${st === 'showing' ? '' : ' is-soon'}" href="${screenUrl(w, true)}">${st === 'showing' ? '入場する' : '作品を見る'}</a>` : ''}`;
            if (mapEl) $$('button', mapEl).forEach(b => b.setAttribute('aria-current', +b.dataset.no === no ? 'true' : 'false'));
        };

        const pAt = z => (z - M.zStart) / (M.zEnd - M.zStart);
        const update = () => {
            raf = 0;
            if (!M) return;
            const r = sec.getBoundingClientRect();
            const p = runway ? clamp((top - r.top) / runway, 0, 1) : 0;
            const z = M.zStart + (M.zEnd - M.zStart) * p;
            const f = M.focus(z);
            const tx = stageW * (narrow ? 0.6 : 0.46) - f[0], ty = stageH * (narrow ? 0.36 : 0.5) - f[1];
            svg.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
            let best = 1, bd = 1e9;
            M.screens.forEach(s => { const d = Math.abs(s.z - z); if (d < bd) { bd = d; best = s.no; } });
            setNow(best);
            if (hint) hint.classList.toggle('is-off', p > 0.03);
        };
        const goTo = (no, smooth) => {
            const s = M && M.screens.find(x => x.no === no);
            if (!s) return;
            const y = scrollY + sec.getBoundingClientRect().top - top + clamp(pAt(s.z), 0, 1) * runway;
            scrollTo({ top: Math.round(y), behavior: smooth && !REDUCED ? 'smooth' : 'auto' });
        };
        const layout = () => {
            const hd = $('.hd'), nav = $('.cs-tnav');
            top = (hd ? hd.offsetHeight : 64) + (nav ? nav.offsetHeight : 0);
            narrow = innerWidth < 760;
            stageW = stage.clientWidth || innerWidth;
            stageH = Math.max(360, innerHeight - top);
            lastW = innerWidth; lastH = innerHeight;
            stage.style.top = top + 'px';
            stage.style.height = stageH + 'px';
            // 扉が2つ、ひとつの画面に収まる大きさ
            const u = Math.round(narrow ? clamp(stageW / 9.6, 34, 56) : clamp(Math.min(stageH / 9.4, stageW / 13), 44, 84));
            M = hallway(pg.slots, en, ja, u);
            cam.innerHTML = M.html;
            svg = $('svg', cam);
            const a = M.focus(M.zStart), b = M.focus(M.zEnd);
            runway = Math.round((M.zEnd - M.zStart) * (narrow ? 62 : 78));
            sec.style.height = (stageH + runway) + 'px';
            curNo = 0;
            update();
        };
        layout();
        addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
        let rt = 0;
        addEventListener('resize', () => {
            clearTimeout(rt);
            rt = setTimeout(() => {
                // スマホでアドレスバーが出入りするだけ（高さが少し変わるだけ）のときは描き直さない
                if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 140) return;
                layout();
            }, 150);
        });
        if (mapEl) mapEl.addEventListener('click', e => { const b = e.target.closest('button[data-no]'); if (b) goTo(+b.dataset.no, true); });
        // キーボードで扉を選んだら、その扉の前まで進む
        cam.addEventListener('focusin', e => { const a = e.target.closest('[data-no]'); if (a) goTo(+a.dataset.no, false); });
        if (hud) hud.hidden = false;
    }

    // ------------------------------------------------------------ 回廊の絵（吹抜屋台）
    //  屋根も手前の壁も描かず、斜め上から見下ろす平行な遠近法。回廊はまっすぐ右斜め上へ伸びる。
    //  扉は左の壁だけ。壁から凹んだところに、回廊から斜めの壁があり（入口の方を向く）、
    //  クッションの棚と両開きの扉。扉の右の壁には横長の上映バナー。
    //  座標：x 回廊の幅方向（左の壁が 0、凹みは −）、y 高さ、z 奥行き（入口が 0）
    function hallway(slots, en, ja, u) {
        const c = 0.72, s = 0.36;                          // 奥行き1につき右へ c、上へ s
        const H = 2.7, W = 4.4, T = 0.16;                  // 壁の高さ・回廊の幅・壁の厚み
        const PSI = 48 * Math.PI / 180, SN = Math.sin(PSI), CS = Math.cos(PSI);   // 扉の壁の向き（回廊から 48°）
        const Fw = 2.4, X = Fw * SN, Zf = Fw * CS;         // 扉の壁の幅・凹みの深さ・奥行き
        const FL = X / c * 1.12;                           // 凹みの手前の壁（視線に沿わせて扉を隠さない）
        const LB = 5.0, E = 2.2, TAIL = 2.6;               // バナーの壁・入口・突き当たりまで
        const STEP = FL + Zf + LB;
        const L = E + slots.length * STEP + TAIL;
        const kxD = SN + CS * c;                           // 扉の壁の横の縮み
        const P = (x, y, z) => [+((x + z * c) * u).toFixed(1), +(-(y + z * s) * u).toFixed(1)];
        const poly = (a, attrs) => `<polygon points="${a.map(p => P(p[0], p[1], p[2]).join(',')).join(' ')}" ${attrs}/>`;
        const FLOOR = `matrix(${u} 0 ${c * u} ${-s * u} 0 0)`;   // 床（x, z）
        // 立っている面：o は左上の点、d は横の向き。面の中の座標は（左からの距離, 上からの深さ）
        const plane = (o, d) => { const q = P(o[0], o[1], o[2]); return `matrix(${((d[0] + d[2] * c) * u).toFixed(2)} ${(-d[2] * s * u).toFixed(2)} 0 ${u} ${q[0]} ${q[1]})`; };
        const fit = (t, max) => { t = String(t || ''); return t.length > max ? t.slice(0, max - 1) + '…' : t; };
        const f2 = v => +v.toFixed(3);
        const m = 30;
        const minX = Math.floor(-(T + 0.3) * u - m), maxX = Math.ceil((W + T + L * c) * u + m);
        const minY = Math.floor(-(H + 0.2 + L * s) * u - m), maxY = Math.ceil(0.3 * u + m);
        const vw = maxX - minX, vh = maxY - minY;

        const G = slots.map((slot, i) => {
            const zA = E + i * STEP, z0 = zA + FL, zB = z0 + Zf, zE = zB + LB;
            return { slot, i, no: slot.no, zA, z0, zB, zE };
        });

        let svg = `<svg class="cs-hw" width="${vw}" height="${vh}" viewBox="${minX} ${minY} ${vw} ${vh}" role="group" aria-label="ホワイエの回廊。左の壁にスクリーンの扉が並ぶ（手前から SCREEN 1、2…）">
        <defs>
            <radialGradient id="cs-pool"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".55"/><stop offset=".55" stop-color="#ffb35c" stop-opacity=".12"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-bpool"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".22"/><stop offset=".6" stop-color="#9fb8e8" stop-opacity=".05"/><stop offset="1" stop-color="#9fb8e8" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-wash"><stop offset="0" stop-color="#ffd59a" stop-opacity=".34"/><stop offset=".6" stop-color="#ffb35c" stop-opacity=".06"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
            <radialGradient id="cs-endglow" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".28"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
            <linearGradient id="cs-bnshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
            <linearGradient id="cs-bnsoon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1416"/><stop offset="1" stop-color="#120a0b"/></linearGradient>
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
            <pattern id="cs-panel" width=".3" height="4" patternUnits="userSpaceOnUse">
                <rect width=".012" height="4" fill="#000" fill-opacity=".22"/><rect x=".012" width=".008" height="4" fill="#fff" fill-opacity=".035"/>
            </pattern>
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
        // 面の中の文字（面の縮みを打ち消して読みやすく）
        const txt = (k, a, t, str, size, cls, anchor) => `<g transform="translate(${f2(a)} ${f2(t)}) scale(${f2(clamp(1 / k, 0.7, 1.5))} 1)"><text class="${cls}" text-anchor="${anchor || 'middle'}" font-size="${size}">${str}</text></g>`;
        // 左の壁（x=0）の一枚
        const WALL = (z, len, inner) => `<g transform="${plane([0, H, z], [0, 0, 1])}">
            <rect class="cs-wall" width="${f2(len)}" height="${H}"/>
            <rect width="${f2(len)}" height="${H}" fill="url(#cs-panel)"/>
            ${inner || ''}
            <rect width="${f2(len)}" height=".07" fill="#2f2325"/>
            <rect y="${f2(H - 0.12)}" width="${f2(len)}" height=".12" fill="#170f10"/>
        </g>`;

        // 横長の上映バナー（扉の右の壁）
        const banner = g => {
            const w = g.slot.work, st = statusOf(w), img = w ? posterOf(w, false) : '';
            const a0 = 0.42, a1 = LB - 0.38, t0 = 0.36, t1 = 1.92, bw = a1 - a0, bh = t1 - t0, cap = 0.34;
            const ix = a0 + 0.06, iy = t0 + 0.06, iw = bw - 0.12, ih = bh - 0.12 - cap;
            const label = st === 'showing' ? '上映中' : st === 'soon' ? '近日上映' : '準備中';
            let face;
            if (img) face = `<image class="cs-bn__img" href="${esc(img)}" x="${f2(ix)}" y="${f2(iy)}" width="${f2(iw)}" height="${f2(ih)}" preserveAspectRatio="xMidYMid slice"/>
                <rect x="${f2(ix)}" y="${f2(iy)}" width="${f2(iw)}" height="${f2(ih)}" fill="url(#cs-bnshade)"/>`;
            else face = `<rect x="${f2(ix)}" y="${f2(iy)}" width="${f2(iw)}" height="${f2(ih)}" fill="url(#cs-bnsoon)"/>
                ${txt(c, a0 + bw / 2, iy + ih / 2 + 0.02, w ? esc(fit(w.title, 12)) : 'COMING SOON', w ? 0.24 : 0.26, w ? 'cs-bn__big cs-bn__big--ja' : 'cs-bn__big')}
                ${txt(c, a0 + bw / 2, iy + ih / 2 + 0.3, w && w.en ? esc(fit(w.en, 26)) : w ? '近日上映' : 'スクリーンの準備中です', 0.095, 'cs-bn__sub')}`;
            return `<ellipse cx="${f2(a0 + bw / 2)}" cy="${f2(t0 + bh / 2)}" rx="${f2(bw * 0.62)}" ry="${f2(bh * 0.9)}" fill="url(#cs-wash)" class="cs-wash"/>
                <rect class="cs-bn__glow" x="${f2(a0 - 0.05)}" y="${f2(t0 - 0.05)}" width="${f2(bw + 0.1)}" height="${f2(bh + 0.1)}" rx=".04"/>
                <rect class="cs-bn" x="${f2(a0)}" y="${f2(t0)}" width="${f2(bw)}" height="${f2(bh)}" rx=".03"/>
                ${face}
                <rect x="${f2(ix)}" y="${f2(t1 - 0.06 - cap)}" width="${f2(iw)}" height="${f2(cap)}" fill="#0b0708"/>
                ${txt(c, ix + 0.14, t1 - 0.06 - cap / 2 + 0.05, `SCREEN ${g.no}`, 0.13, 'cs-bn__no', 'start')}
                ${w ? txt(c, ix + 1.45, t1 - 0.06 - cap / 2 + 0.05, esc(fit(w.title, 12)), 0.13, 'cs-bn__t', 'start') : ''}
                ${txt(c, ix + iw - 0.14, t1 - 0.06 - cap / 2 + 0.05, label, 0.11, `cs-bn__st cs-st--${st}`, 'end')}`;
        };

        // 凹みの中：入口の方を向いた斜めの壁（サイン・扉）と、クッションの棚
        const alcove = g => {
            const w = g.slot.work, st = statusOf(w), i = g.i, img = w ? posterOf(w, false) : '';
            const dA0 = 1.0, dA1 = 2.22, tD = 0.98, dw = (dA1 - dA0) / 2, dh = H - tD, dc = (dA0 + dA1) / 2;
            const wp = a => [-X + a * SN, g.z0 + a * CS];               // 扉の壁の上の点（平面 x, z）
            const off = (p, d) => [p[0] + CS * d, p[1] - SN * d];        // 回廊の方へ d だけ出す
            let o = '';
            // 扉の壁
            o += `<g transform="${plane([-X, H, g.z0], [SN, 0, CS])}">
                <clipPath id="cs-fw${i}"><rect width="${Fw}" height="${H}"/></clipPath>
                <rect class="cs-fac" width="${Fw}" height="${H}"/>
                <rect width="${Fw}" height="${H}" fill="url(#cs-panel)"/>
                <ellipse class="cs-wash" cx="${f2(dc)}" cy=".4" rx="1.2" ry="1.2" fill="url(#cs-wash)" clip-path="url(#cs-fw${i})"/>
                <rect width="${Fw}" height=".07" fill="#2f2325"/>
                <rect y="${f2(H - 0.1)}" width="${Fw}" height=".1" fill="#120a0b"/>
                <rect class="cs-sign" x="${f2(dA0 - 0.1)}" y=".14" width="${f2(dA1 - dA0 + 0.2)}" height=".5" rx=".03"/>
                ${txt(kxD, dc, 0.5, `<tspan font-size=".13" class="cs-sign__s">SCREEN</tspan><tspan dx=".06">${g.no}</tspan>`, 0.3, 'cs-sign__t')}
                <rect class="cs-board" x="${f2(dA0 - 0.1)}" y=".7" width="${f2(dA1 - dA0 + 0.2)}" height=".17" rx=".02"/>
                ${txt(kxD, dc, 0.82, w ? `${st === 'showing' ? '● 上映中' : '近日上映'}　${esc(fit(w.title, 9))}` : '準備中', 0.075, `cs-board__t cs-st--${st}`)}
                <rect x="${f2(dA0 - 0.07)}" y="${f2(tD - 0.07)}" width="${f2(dA1 - dA0 + 0.14)}" height="${f2(dh + 0.07)}" fill="#0f0808"/>
                <clipPath id="cs-dw${i}"><rect x="${dA0}" y="${tD}" width="${f2(dA1 - dA0)}" height="${f2(dh)}"/></clipPath>
                <g clip-path="url(#cs-dw${i})">
                    <rect x="${dA0}" y="${tD}" width="${f2(dA1 - dA0)}" height="${f2(dh)}" fill="#070404"/>
                    <rect class="cs-in" x="${dA0}" y="${tD}" width="${f2(dA1 - dA0)}" height="${f2(dh)}" fill="url(#cs-inglow)"/>
                    ${img ? `<image class="cs-glimpse" href="${esc(img)}" x="${f2(dc - 0.3)}" y="${f2(tD + 0.24)}" width=".6" height=".34" preserveAspectRatio="xMidYMid slice"/>` : ''}
                    <g transform="translate(${dA0} ${tD})"><g class="cs-door">${leaf(f2(dw), f2(dh))}</g></g>
                    <g transform="translate(${dA1} ${tD}) scale(-1 1)"><g class="cs-door">${leaf(f2(dw), f2(dh))}</g></g>
                </g>
                <rect class="cs-dframe" x="${dA0}" y="${tD}" width="${f2(dA1 - dA0)}" height="${f2(dh)}"/>
            </g>`;
            // クッションの棚（お子さま用の座高クッションが積んである）
            const sa0 = 0.1, sa1 = 0.84, sh = 1.3, sd = 0.34, sw = sa1 - sa0;
            const BL = wp(sa0), BR = wp(sa1), FL_ = off(BL, sd), FR = off(BR, sd);
            o += poly([[BL[0], 0, BL[1]], [FL_[0], 0, FL_[1]], [FL_[0], sh, FL_[1]], [BL[0], sh, BL[1]]], 'fill="#140d0d"');
            o += poly([[BL[0], sh, BL[1]], [BR[0], sh, BR[1]], [FR[0], sh, FR[1]], [FL_[0], sh, FL_[1]]], 'fill="#3b2d27"');
            let shelf = `<rect width="${f2(sw)}" height="${sh}" fill="#1c1414"/>`;
            [0.05, 0.47, 0.89].forEach(t => {
                for (let k = 0; k < 2; k++) {
                    const cx = 0.05 + k * (sw / 2 - 0.02), cw = sw / 2 - 0.07;
                    for (let j = 0; j < 4; j++) {
                        const cy = t + 0.33 - (j + 1) * 0.075;
                        shelf += `<rect class="cs-cush${(j + k) % 3 === 0 ? ' cs-cush--b' : ''}" x="${f2(cx)}" y="${f2(cy)}" width="${f2(cw)}" height=".068" rx=".03"/>`;
                    }
                }
                shelf += `<rect y="${f2(t + 0.33)}" width="${f2(sw)}" height=".05" fill="#4a3a30"/>`;
            });
            shelf += `<rect width="${f2(sw)}" height="${sh}" fill="none" stroke="#5a4636" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
            o += `<g transform="${plane([FL_[0], sh, FL_[1]], [SN, 0, CS])}">${shelf}</g>`;
            // 凹みの手前の壁（ほとんど真横から見えるので細い）
            const len = Math.hypot(X, FL);
            o += `<g transform="${plane([0, H, g.zA], [-X / len, 0, FL / len])}"><rect width="${f2(len)}" height="${H}" fill="#1d1415"/></g>`;
            return o;
        };

        const group = g => {
            const w = g.slot.work, st = statusOf(w);
            const dp = [-X + 1.61 * SN + CS * 1.0, g.z0 + 1.61 * CS - SN * 1.0];
            const pools = `<g transform="${FLOOR}">
                <ellipse class="cs-pool" cx="${f2(dp[0])}" cy="${f2(dp[1])}" rx="1.3" ry="1.2" fill="url(#cs-pool)"/>
                <ellipse class="cs-bpool" cx="1.1" cy="${f2(g.zB + LB / 2)}" rx="1.5" ry="2.2" fill="url(#cs-bpool)"/>
            </g>`;
            const body = pools + WALL(g.zB, LB, banner(g)) + alcove(g);
            const label = w ? `SCREEN ${g.no}　${w.title}（${st === 'showing' ? '上映中' : '近日上映'}）` : `SCREEN ${g.no}（準備中）`;
            return w
                ? `<a class="cs-th cs-th--${st}" href="${screenUrl(w, true)}" data-no="${g.no}" aria-label="${esc(label)}"><title>${esc(label)}</title>${body}</a>`
                : `<g class="cs-th cs-th--empty" data-no="${g.no}" role="img" aria-label="${esc(label)}">${body}</g>`;
        };

        // 床（絨毯・中央の通路・足元の灯り）。左の縁は凹みに沿う
        let edge = '';
        G.slice().reverse().forEach(g => { edge += ` L0 ${f2(g.zB)} L${f2(-X)} ${f2(g.z0)} L0 ${f2(g.zA)}`; });
        const floorPath = `M0 0 L${W} 0 L${W} ${f2(L)} L0 ${f2(L)}${edge} Z`;
        const rx0 = W / 2 - 0.5;
        svg += poly([[-T, 0, 0], [W + T, 0, 0], [W + T, -0.16, 0], [-T, -0.16, 0]], 'fill="#140a0c"');
        svg += `<g transform="${FLOOR}">
            <path d="${floorPath}" fill="url(#cs-carpet)"/>
            <path d="${floorPath}" fill="#000" fill-opacity=".2"/>
            <rect x="${rx0}" y="0" width="1.6" height="${f2(L)}" fill="url(#cs-runner)"/>
            <rect x="${rx0}" y="0" width=".035" height="${f2(L)}" fill="url(#cs-brass)" opacity=".7"/>
            <rect x="${f2(rx0 + 1.565)}" y="0" width=".035" height="${f2(L)}" fill="url(#cs-brass)" opacity=".7"/>
            ${Array.from({ length: Math.floor(L / 0.6) }, (_, k) => { const z = f2(0.3 + k * 0.6); return `<circle cx="${f2(rx0 - 0.1)}" cy="${z}" r=".026" class="cs-led"/><circle cx="${f2(rx0 + 1.7)}" cy="${z}" r=".026" class="cs-led"/>`; }).join('')}
            <rect x="0" y="0" width="${W}" height=".05" fill="url(#cs-brass)" opacity=".6"/>
        </g>`;
        // 突き当たり：館名の看板と非常口
        const sx = W / 2 - 1.55, sw = 3.1;
        let bl = '';
        for (let x = sx + 0.1; x <= sx + sw - 0.1 + 1e-6; x += 0.148) bl += `M${f2(x - 0.024)} .49a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0M${f2(x - 0.024)} 1.21a.024 .024 0 1 0 .048 0a.024 .024 0 1 0 -.048 0`;
        svg += `<g transform="${plane([0, H, L], [1, 0, 0])}">
            <rect width="${W}" height="${H}" fill="#211617"/>
            <rect width="${W}" height="${H}" fill="url(#cs-panel)"/>
            <ellipse cx="${W / 2}" cy="1.3" rx="2.1" ry="1.1" fill="url(#cs-endglow)"/>
            <rect x="${sx}" y=".42" width="${sw}" height=".86" rx=".04" fill="#0d0708" stroke="#a8823f" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
            <path class="cs-bulb" d="${bl}"/>
            <text class="cs-end__t" x="${W / 2}" y=".93" text-anchor="middle" font-size=".28">${esc(en)}</text>
            <text class="cs-end__s" x="${W / 2}" y="1.12" text-anchor="middle" font-size=".11">${esc(ja)}</text>
            <rect x="${f2(W - 0.95)}" y="1.5" width=".62" height=".24" rx=".02" fill="#13894e"/>
            <text x="${f2(W - 0.64)}" y="1.665" text-anchor="middle" font-size=".12" fill="#e8fff2">EXIT</text>
            <rect y="${f2(H - 0.1)}" width="${W}" height=".1" fill="#120a0b"/>
        </g>`;
        // 奥から手前へ：突き当たり手前の壁 → 各スクリーン（バナーの壁・凹み）→ 入口の壁
        const zLast = G.length ? G[G.length - 1].zE : E;
        svg += WALL(zLast, L - zLast, '');
        G.slice().reverse().forEach(g => { svg += group(g); });
        // 入口の壁：フロア案内
        const zA1 = G.length ? G[0].zA : L;
        svg += WALL(0, zA1, `<rect class="cs-dir" x=".35" y=".55" width="${f2(Math.max(0.6, zA1 - 0.7))}" height=".72" rx=".03"/>
            ${txt(c, zA1 / 2, 0.83, 'SCREEN', 0.12, 'cs-dir__s')}
            ${txt(c, zA1 / 2, 1.1, `1–${G.length}`, 0.22, 'cs-dir__t')}`);
        // 壁の天端（屋根を外した切り口）：凹みに沿って一続きに
        const pts = [[0, 0]];
        G.forEach(g => { pts.push([0, g.zA], [-X, g.z0], [0, g.zB]); });
        pts.push([0, L]);
        const offs = pts.map((p, k) => {
            const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
            const n1 = k > 0 ? nrm(pts[k - 1], p) : nrm(p, pts[k + 1]);
            const n2 = k < pts.length - 1 ? nrm(p, pts[k + 1]) : n1;
            const dot = n1[0] * n2[0] + n1[1] * n2[1];
            const sc = T / Math.max(0.35, 1 + dot);
            return [p[0] + (n1[0] + n2[0]) * sc, p[1] + (n1[1] + n2[1]) * sc];
        });
        svg += poly(pts.map(p => [p[0], H, p[1]]).concat(offs.slice().reverse().map(p => [p[0], H, p[1]])), 'class="cs-cap"');
        svg += poly([[0, H, L], [W + T, H, L], [W + T, H, L + T], [offs[offs.length - 1][0], H, L + T]], 'class="cs-cap"');
        svg += poly([[-T, 0, 0], [0, 0, 0], [0, H, 0], [-T, H, 0]], 'fill="#120c0d"');
        // 右の低い壁（手前の壁は切り取って低く）
        const ph = 0.34;
        svg += poly([[W + T, 0, 0], [W + T, 0, L], [W + T, ph, L], [W + T, ph, 0]], 'fill="#1c1415"');
        svg += poly([[W, ph, 0], [W + T, ph, 0], [W + T, ph, L], [W, ph, L]], 'class="cs-cap"');
        svg += poly([[W, 0, 0], [W + T, 0, 0], [W + T, ph, 0], [W, ph, 0]], 'fill="#120c0d"');
        // 入口のポール（ロープは外してある＝どうぞお入りください）
        const zP = 0.4, xa = W / 2 - 0.55, xb = W / 2 + 0.55, hp = 0.95;
        const post = x => {
            const b = P(x, 0, zP), t = P(x, hp, zP);
            return `<g transform="${FLOOR}"><ellipse cx="${x}" cy="${zP}" rx=".13" ry=".13" fill="#5a4426"/></g>
                <line x1="${b[0]}" y1="${b[1]}" x2="${t[0]}" y2="${t[1]}" stroke="url(#cs-brass)" stroke-width="${f2(u * 0.045)}"/>
                <circle cx="${t[0]}" cy="${t[1]}" r="${f2(u * 0.05)}" fill="#e2bf78"/>`;
        };
        const ta = P(xa, hp - 0.06, zP), fl = P(xa + 0.28, 0.02, zP - 0.18);
        svg += post(xa) + post(xb) + `<path class="cs-rope" stroke-width="${f2(u * 0.05)}" d="M${ta[0]} ${ta[1]} C ${ta[0] + 4} ${ta[1] + u * 0.4}, ${fl[0] - 6} ${fl[1] - 6}, ${fl[0]} ${fl[1]}"/>`;
        svg += '</svg>';

        // カメラが見る点（回廊の左の壁ぎわ）。SVG の左上からのピクセル
        const focus = z => { const q = P(0.3, 1.0, z); return [q[0] - minX, q[1] - minY]; };
        const screens = G.map(g => ({ no: g.no, z: g.zB + 0.3 }));
        const zStart = screens.length ? Math.min(screens[0].z - 0.6, E + 3) : 2;
        const zEnd = Math.max(zStart + 1, L - 1.4);
        return { html: svg, focus, screens, zStart, zEnd };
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
        const room = inTheater ? `SCREEN ${no}` : 'ARCHIVE';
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
                ${prev ? `<a class="cs-pn__a" href="screen.html?w=${encodeURIComponent(prev.id)}"><small>← ${prev ? (idx <= pg.screens ? 'SCREEN ' + idx : 'ARCHIVE') : ''}</small>${esc(prev.title)}</a>` : '<span></span>'}
                <a class="cs-pn__lobby" href="../chance.html">ロビーに戻る</a>
                ${next ? `<a class="cs-pn__a cs-pn__a--next" href="screen.html?w=${encodeURIComponent(next.id)}"><small>${idx + 2 <= pg.screens ? 'SCREEN ' + (idx + 2) : 'ARCHIVE'} →</small>${esc(next.title)}</a>` : '<span></span>'}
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
