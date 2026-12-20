/* =====================================================================
   伏流 — 写真の共通トーン（photo-tone.js）
   写真にかける色の加工。トップは index.html、サブページは article.js が読み込む。
   CSS 側で filter: var(--photo-tone) を付けた写真にだけかかる（ここでその中身＝SVG フィルタを用意する）。
     かける  : トップの写真すべて／サブページの「ほかの記事」のサムネ・コラボレーターの写真
     かけない: 記事・ニュースを開いたときのカバー写真と本文の写真（作品の色をそのまま見せるため）

   いまの加工は「ポートラ」風：低コントラストでやわらかい暖色のフィルム調。
     1. 色の混ぜ方（MIX）… 彩度をほんの少し落とし、緑を黄み寄りに、青を少しくすませる
     2. トーンカーブ（CURVE）… 黒を少し持ち上げてやわらかく、白は赤を残して緑・青を下げる → クリーム色
   強さは STRENGTH で調整（0 = 加工なし、1 = いまの見た目、1 より大きくするとさらに強く）。
   ===================================================================== */
(function () {
    'use strict';
    const STRENGTH = 1;

    // 1. 色の混ぜ方（行ごとに 出力の R / G / B = 入力の R, G, B の割合）
    const MIX = [
        [0.9606, 0.0358, 0.0036],
        [0.0676, 0.8908, 0.0416],
        [0.0106, 0.0928, 0.8966],
    ];
    // 2. 0〜1 の入力を 17 等分した点での出力（各色のトーンカーブ）
    const CURVE = {
        R: [0.050, 0.112, 0.174, 0.237, 0.300, 0.365, 0.431, 0.496, 0.560, 0.622, 0.684, 0.744, 0.800, 0.853, 0.902, 0.951, 1.000],
        G: [0.050, 0.107, 0.164, 0.222, 0.280, 0.339, 0.399, 0.459, 0.520, 0.583, 0.648, 0.711, 0.770, 0.823, 0.873, 0.921, 0.970],
        B: [0.060, 0.107, 0.153, 0.201, 0.250, 0.302, 0.357, 0.413, 0.470, 0.530, 0.592, 0.653, 0.710, 0.761, 0.808, 0.854, 0.900],
    };

    if (document.getElementById('fk-photo-tone')) return;
    const mix = (from, to) => from + (to - from) * STRENGTH;
    const n = CURVE.R.length - 1;
    const table = (c) => CURVE[c].map((v, i) => Math.min(1, Math.max(0, mix(i / n, v))).toFixed(3)).join(' ');
    const matrix = MIX.map((row, r) => row.map((v, c) => mix(r === c ? 1 : 0, v).toFixed(4)).join(' ') + ' 0 0').join(' ') + ' 0 0 0 1 0';

    const wrap = document.createElement('div');
    wrap.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">' +
            '<filter id="fk-photo-tone" color-interpolation-filters="sRGB">' +
                `<feColorMatrix type="matrix" values="${matrix}"/>` +
                '<feComponentTransfer>' +
                    `<feFuncR type="table" tableValues="${table('R')}"/>` +
                    `<feFuncG type="table" tableValues="${table('G')}"/>` +
                    `<feFuncB type="table" tableValues="${table('B')}"/>` +
                '</feComponentTransfer>' +
            '</filter>' +
        '</svg>';
    (document.body || document.documentElement).appendChild(wrap.firstChild);
    document.documentElement.style.setProperty('--photo-tone', 'url(#fk-photo-tone)');
})();
