/* เครื่องเล่นเกมทบทวนวิชางานไฟฟ้าในบ้าน — ด่านเรียงลำดับ คัดแยก ตอบคำถาม และอ่านแถบสีตัวต้านทาน */
(function () {
  'use strict';
  const { $, $$, esc, shuffle, pick, sfx } = G;
  const EE = window.EE = {};

  const CSS = `
  .ee-stage-head { display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px; }
  .ee-stage-head h2 { margin:0; font-size:1.25rem; }
  .ee-prog { flex:1; min-width:120px; }
  .ee-lead { color:var(--muted); margin:4px 0 12px; }
  .ee-order { display:grid; gap:10px; }
  .ee-ob { display:flex; align-items:center; gap:10px; padding:12px 14px; border-radius:14px; border:2px solid var(--line); background:#fff; font-size:1.05rem; text-align:left; line-height:1.35; }
  .ee-ob .n { flex:none; display:inline-grid; place-items:center; width:32px; height:32px; border-radius:50%; background:#e5e7eb; color:#374151; font-weight:800; }
  .ee-ob.ok { border-color:var(--good); background:#e8f7ee; pointer-events:none; }
  .ee-ob.ok .n { background:var(--good); color:#fff; }
  .ee-item { text-align:center; padding:18px 14px; }
  .ee-item .e { font-size:3.4rem; line-height:1.1; }
  .ee-item .t { font-family:var(--head); font-size:1.3rem; font-weight:600; margin-top:6px; }
  .ee-bins { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px; margin-top:14px; }
  .ee-bin { padding:14px 10px; border-radius:16px; border:2px dashed var(--line); background:#fff; font-weight:700; font-size:1.05rem; line-height:1.3; }
  .ee-bin .e { display:block; font-size:2rem; }
  .ee-bin.right { border-style:solid; border-color:var(--good); background:#e8f7ee; }
  .ee-bin.wrong { border-style:solid; border-color:var(--bad); background:#fdecec; }
  .ee-q { font-family:var(--head); font-size:1.2rem; font-weight:600; line-height:1.45; margin:4px 0 6px; }
  .ee-res { width:100%; max-width:520px; display:block; margin:6px auto 0; }
  .ee-next { margin-top:12px; }
  `;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  // ---------- resistor helpers ----------
  const COLORS = [['ดำ', '#111'], ['น้ำตาล', '#7a4824'], ['แดง', '#dc2626'], ['ส้ม', '#f97316'], ['เหลือง', '#facc15'],
    ['เขียว', '#16a34a'], ['น้ำเงิน', '#2563eb'], ['ม่วง', '#7e22ce'], ['เทา', '#8c8c91'], ['ขาว', '#fafafa']];
  const GOLD = '#d4af37';
  EE.fmtOhm = v => {
    if (v >= 1e6) return (+(v / 1e6).toFixed(2)) + ' MΩ';
    if (v >= 1e3) return (+(v / 1e3).toFixed(2)) + ' kΩ';
    return (+v.toFixed(2)) + ' Ω';
  };
  EE.resistorSvg = (a, b, m) => {
    const band = (x, c) => `<rect x="${x}" y="22" width="22" height="76" fill="${c}" stroke="rgba(0,0,0,.15)"/>`;
    return `<svg class="ee-res" viewBox="0 0 520 120" role="img" aria-label="ตัวต้านทานแถบสี">
      <line x1="0" y1="60" x2="520" y2="60" stroke="#9ca3af" stroke-width="8"/>
      <rect x="110" y="20" width="300" height="80" rx="38" fill="#e2c8a0" stroke="#a07850" stroke-width="3"/>
      ${band(150, COLORS[a][1])}${band(190, COLORS[b][1])}${band(230, COLORS[m][1])}${band(350, GOLD)}
    </svg>`;
  };
  EE.resistorQ = () => {
    const a = 1 + Math.floor(Math.random() * 9), b = Math.floor(Math.random() * 10), m = Math.floor(Math.random() * 6);
    const v = (a * 10 + b) * Math.pow(10, m);
    const opts = new Set([EE.fmtOhm(v)]);
    const cands = [(b * 10 + a) * Math.pow(10, m), v * 10, v / 10, (a * 10 + b) * Math.pow(10, Math.max(0, m - 1)), (a * 10 + b) * Math.pow(10, m + 1), ((a % 9 + 1) * 10 + b) * Math.pow(10, m)];
    for (const c of shuffle(cands)) { if (opts.size >= 4) break; if (c >= 1 && b * 10 + a !== 0) opts.add(EE.fmtOhm(c)); }
    const choices = shuffle([...opts]);
    return { q: 'ตัวต้านทานนี้มีค่าเท่าใด', svg: EE.resistorSvg(a, b, m), choices, answer: choices.indexOf(EE.fmtOhm(v)),
      explain: `${COLORS[a][0]} = ${a}, ${COLORS[b][0]} = ${b}, ${COLORS[m][0]} = คูณ ${Math.pow(10, m).toLocaleString()} ได้ ${(a * 10 + b).toLocaleString()} × ${Math.pow(10, m).toLocaleString()} = ${EE.fmtOhm(v)} ทอง ±5%` };
  };

  // ---------- runner ----------
  // o = {unit, title, color, emoji, desc, how:[...], key, stages:[...]}
  EE.run = function (o) {
    G.frame({ unit: o.unit, title: o.title, color: o.color });
    const app = $('#app');
    let score, right, total, combo, review;
    const hud = () => G.hud(`<span>⭐ ${score}</span>${combo > 1 ? `<span>🔥 x${combo}</span>` : ''}`);
    const hit = (el, txt) => { right++; total++; combo++; const pts = 10 + Math.min(combo - 1, 5) * 2; score += pts; if (combo > 1) sfx.combo(combo); else sfx.good(); if (el) G.floatAt(el, '+' + pts); hud(); };
    const miss = (el, note) => { total++; combo = 0; sfx.bad(); if (el) { G.shake(el); G.floatAt(el, '✗', '#dc2626'); } if (note && review.length < 8 && !review.includes(note)) review.push(note); hud(); };

    function start() {
      app.innerHTML = `<div class="g-card g-center g-pop">
        <div class="g-hero">${o.emoji}</div><h2>${esc(o.title)}</h2><p>${esc(o.desc)}</p>
        <ol class="g-how">${o.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
        <p class="g-best">มี ${o.stages.length} ด่าน · สถิติสูงสุด ${G.best(o.key).best}</p>
        <div class="g-row"><button class="g-btn big" id="go">▶ เริ่มเล่น</button></div></div>`;
      $('#go').onclick = () => { score = 0; right = 0; total = 0; combo = 0; review = []; hud(); runStage(0); };
    }

    function head(i, s) {
      return `<div class="ee-stage-head"><h2>ด่าน ${i + 1}/${o.stages.length} ${esc(s.title)}</h2>
        <div class="ee-prog g-bar"><i style="width:${(i / o.stages.length) * 100}%"></i></div></div>${s.lead ? `<p class="ee-lead">${esc(s.lead)}</p>` : ''}`;
    }

    function runStage(i) {
      if (i >= o.stages.length) return finish();
      const s = o.stages[i];
      const next = () => { G.toast('ผ่านด่าน ' + (i + 1) + ' แล้ว', 'good', 1100); setTimeout(() => runStage(i + 1), 500); };
      ({ order: stOrder, sort: stSort, quiz: stQuiz })[s.type](i, s, next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // tap the steps in the right order
    function stOrder(i, s, next) {
      const want = s.items; let k = 0;
      app.innerHTML = `<div class="g-card">${head(i, s)}<div class="ee-order">${shuffle(want.map((t, j) => j)).map(j =>
        `<button class="ee-ob" data-j="${j}"><span class="n">?</span><span>${esc(want[j])}</span></button>`).join('')}</div></div>`;
      $$('.ee-ob', app).forEach(b => b.onclick = () => {
        const j = +b.dataset.j;
        if (j === k) { b.classList.add('ok'); $('.n', b).textContent = k + 1; hit(b); k++; if (k === want.length) setTimeout(next, 500); }
        else miss(b, `${s.title}: ขั้นที่ ${k + 1} คือ “${want[k]}”`);
      });
    }

    // one item at a time, tap the right bin
    function stSort(i, s, next) {
      const items = s.pick ? pick(s.items, s.pick) : shuffle(s.items); let k = 0;
      const show = () => {
        if (k >= items.length) return next();
        const it = items[k];
        app.innerHTML = `<div class="g-card">${head(i, s)}
          <div class="g-card ee-item g-pop"><div class="e">${it.e || '❓'}</div><div class="t">${esc(it.t)}</div><div class="g-best">ชิ้นที่ ${k + 1} จาก ${items.length}</div></div>
          <div class="ee-bins">${s.bins.map(b => `<button class="ee-bin" data-b="${b.key}">${b.e ? `<span class="e">${b.e}</span>` : ""}${esc(b.label)}</button>`).join('')}</div>
          <div class="g-explain hidden"></div><div class="g-row ee-next"><button class="g-btn hidden" id="nx">ต่อไป ›</button></div></div>`;
        let done = false;
        $$('.ee-bin', app).forEach(b => b.onclick = () => {
          if (done) return; done = true;
          const ok = b.dataset.b === it.bin;
          b.classList.add(ok ? 'right' : 'wrong');
          if (!ok) $(`.ee-bin[data-b="${it.bin}"]`, app).classList.add('right');
          ok ? hit(b) : miss(b, `${it.t} → ${s.bins.find(x => x.key === it.bin).label}`);
          const ex = $('.g-explain', app); ex.innerHTML = (ok ? '✅ ' : '❌ ') + esc(it.x || ''); ex.classList.toggle('hidden', !it.x && ok);
          if (ok && !it.x) { k++; setTimeout(show, 650); return; }
          const nb = $('#nx', app); nb.classList.remove('hidden'); nb.focus(); nb.onclick = () => { k++; show(); };
        });
      };
      show();
    }

    // multiple-choice, fixed list or generated
    function stQuiz(i, s, next) {
      const n = s.n || (s.qs ? s.qs.length : 5);
      const qs = s.gen ? Array.from({ length: n }, () => s.gen()) : (s.pick ? pick(s.qs, s.pick) : shuffle(s.qs));
      let k = 0;
      const show = () => {
        if (k >= qs.length) return next();
        const q = qs[k];
        const order = shuffle(q.choices.map((c, j) => j));
        app.innerHTML = `<div class="g-card">${head(i, s)}<div class="g-best">ข้อ ${k + 1} จาก ${qs.length}</div>
          ${q.svg || ''}<div class="ee-q">${esc(q.q)}</div>
          <div class="g-opts">${order.map(j => `<button class="g-opt" data-j="${j}">${esc(q.choices[j])}</button>`).join('')}</div>
          <div class="g-explain hidden"></div><div class="g-row ee-next"><button class="g-btn hidden" id="nx">ต่อไป ›</button></div></div>`;
        let done = false;
        $$('.g-opt', app).forEach(b => b.onclick = () => {
          if (done) return; done = true;
          const ok = +b.dataset.j === q.answer;
          b.classList.add(ok ? 'right' : 'wrong');
          if (!ok) $(`.g-opt[data-j="${q.answer}"]`, app).classList.add('right');
          ok ? hit(b) : miss(b, `${q.q} → ${q.choices[q.answer]}`);
          const ex = $('.g-explain', app); ex.innerHTML = (ok ? '✅ <b>ถูกต้อง</b> ' : '❌ <b>ยังไม่ถูก</b> ') + esc(q.explain || ''); ex.classList.remove('hidden');
          const nb = $('#nx', app); nb.classList.remove('hidden'); nb.focus(); nb.onclick = () => { k++; show(); };
        });
      };
      show();
    }

    function finish() {
      const acc = total ? right / total : 0;
      const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
      G.end({ host: app, emoji: stars === 3 ? '🏆' : stars === 2 ? '🎉' : '💪', title: stars === 3 ? 'ยอดเยี่ยม ได้เหรียญ ' + o.badge : stars === 2 ? 'เก่งมาก เกือบเต็มแล้ว' : 'ลองอีกครั้งนะ',
        score, stars, key: o.key, lines: [`ตอบถูก ${right} จาก ${total} ครั้ง (${Math.round(acc * 100)}%)`], review, again: start });
    }

    start();
  };
})();
