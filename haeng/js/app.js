/* 화면 구성과 상호작용 */
{
  const L = G.law;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } }
  };
  const ICONS = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    check: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 3 3 5-6"/>',
    send: '<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>',
    seal: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 10h6M9 14h6"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    qa: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14"/><path d="M12 17.5v.01"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* 1) 섹션 렌더 */
  const qaSec = { id: 'qa', nav: '질의', icon: 'qa', title: '자주 묻는 질문 55', concl: '편람 제5장 질의·답변을 짧게 줄였습니다. 검색하거나 분류를 눌러 찾아보세요.', html: () => `
    <label class="lb" for="qa-q">질문 검색</label>
    <input type="search" id="qa-q" placeholder="예: 전결, 관인, 공무직, 등록번호" autocomplete="off">
    <div class="filters" role="group" aria-label="분류" id="qa-f"></div>
    <p class="count" id="qa-c" aria-live="polite"></p>
    <div id="qa-list"></div>` };
  const secs = G.sections.concat([qaSec]);
  $('#sections').innerHTML = secs.map(s => `
    <section class="sec" id="sec-${s.id}" aria-labelledby="h-${s.id}"><div class="wrap">
      <h2 id="h-${s.id}">${s.title}</h2>
      <div class="concl"><strong>한 줄 결론</strong>${s.concl}</div>
      ${s.html(L)}
    </div></section>`).join('');

  /* 2) 이동 메뉴 */
  const navItems = [{ id: 'home', nav: '처음', icon: 'home' }].concat(secs);
  $('#toc').innerHTML = navItems.map(s => `<a href="#sec-${s.id}" data-id="${s.id}">${s.id === 'home' ? '기안문 구조' : s.title.replace(/:.*/, '')}</a>`).join('');
  const tabSet = ['home', 'writing', 'approval', 'qa'];
  const tabLabel = { home: '구조', writing: '작성', approval: '결재', send: '시행', qa: '질의' };
  const tabIcon = { home: 'home', writing: 'pen', approval: 'check', send: 'send', qa: 'qa' };
  $('#tabs').innerHTML = tabSet.map(id => `<a href="#sec-${id}" data-id="${id}">${icon(tabIcon[id])}<span>${tabLabel[id]}</span></a>`).join('')
    + `<a href="#search" data-open-search>${icon('search')}<span>검색</span></a>`;
  const order = navItems.map(s => s.id);
  const spy = new IntersectionObserver(ents => {
    ents.forEach(e => { if (e.isIntersecting) mark(e.target.id.replace('sec-', '')); });
  }, { rootMargin: '-35% 0px -60% 0px' });
  order.forEach(id => { const el = document.getElementById('sec-' + id); if (el) spy.observe(el); });
  function mark(id) {
    document.querySelectorAll('#toc a').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    let tab = id;
    if (!tabSet.includes(id)) { const i = order.indexOf(id); for (let j = i; j >= 0; j--) if (tabSet.includes(order[j])) { tab = order[j]; break; } }
    document.querySelectorAll('#tabs a[data-id]').forEach(a => { const on = a.dataset.id === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  mark('home');

  /* 3) 기안문 도해 */
  const Z = G.zones(L);
  const panel = $('#panel');
  function showZone(k, focusPanel) {
    const z = Z[k]; if (!z) return;
    document.querySelectorAll('#doc .z').forEach(b => b.setAttribute('aria-pressed', b.dataset.z === k ? 'true' : 'false'));
    panel.innerHTML = `<h3>${z.t}</h3><p>${z.p}</p><ul>${z.li.map(x => `<li>${x}</li>`).join('')}</ul>${G.laws.apply(null, z.law)}`;
    if (focusPanel && window.matchMedia('(max-width: 899px)').matches) panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  }
  document.querySelectorAll('#doc .z').forEach(b => b.addEventListener('click', () => showZone(b.dataset.z, true)));
  showZone('sender', false);
  G.showZone = showZone;

  /* 4) 표기 점검기 */
  const lin = $('#lint-in'), lout = $('#lint-out'), lfix = $('#lint-fixed'), lsum = $('#lint-sum');
  function runLint() {
    const text = lin.value; const found = []; let fixed = text;
    G.lintRules.forEach(r => {
      r.re.lastIndex = 0;
      text.replace(r.re, function () {
        const m = arguments[0];
        const rep = typeof r.fix === 'function' ? r.fix.apply(null, arguments) : m.replace(new RegExp(r.re.source), r.fix);
        if (rep !== m) found.push({ m: m.trim(), rep: rep.trim(), why: r.why });
        return m;
      });
      r.re.lastIndex = 0;
      fixed = fixed.replace(r.re, function () { const m = arguments[0]; return typeof r.fix === 'function' ? r.fix.apply(null, arguments) : m.replace(new RegExp(r.re.source), r.fix); });
    });
    if (text.trim() && !/끝\.\s*$/.test(text.trim()) && /바랍니다\.\s*$/.test(text.trim())) {
      found.push({ m: '문서 마지막', rep: '…바랍니다.  끝.', why: '본문이 끝나면 2타 띄우고 "끝."을 씁니다.' });
    }
    lout.innerHTML = found.length ? found.map(f => `<li><em>${esc(f.m)}</em> <span class="arrow">→</span> ${esc(f.rep)}<br><span class="note">${esc(f.why)}</span></li>`).join('')
      : (text.trim() ? '<li class="okay">편람 예시 기준으로 고칠 곳을 찾지 못했습니다.</li>' : '');
    lsum.textContent = text.trim() ? `점검 결과 ${found.length}건` : '문장을 입력하면 점검합니다.';
    lfix.value = fixed;
    store.set('lintText', text);
  }
  const saved = store.get('lintText', null); if (saved) lin.value = saved;
  $('#lint-run').addEventListener('click', runLint);
  let lt; lin.addEventListener('input', () => { clearTimeout(lt); lt = setTimeout(runLint, 400); });
  $('#lint-clear').addEventListener('click', () => { lin.value = ''; runLint(); lin.focus(); });
  $('#lint-copy').addEventListener('click', async e => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(lfix.value); btn.textContent = '복사했습니다'; }
    catch (err) { lfix.select(); btn.textContent = '선택됨, 직접 복사하세요'; }
    setTimeout(() => { btn.textContent = '고친 문장 복사'; }, 1800);
  });
  runLint();

  /* 5) 서명란 연습 */
  const modes = G.signModes; const seg = $('#sign-seg');
  seg.innerHTML = Object.keys(modes).map(k => `<button type="button" data-k="${k}" aria-pressed="false">${modes[k].label}</button>`).join('');
  function showSign(k) {
    const m = modes[k];
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    $('#sign-box').innerHTML = m.cells.map(c => `<div class="cell"><div class="pos">${c[0]}</div>${c[2] ? `<div class="mk">${c[2]}</div>` : ''}<div class="nm">${c[1] || '&nbsp;'}</div>${c[3] ? `<div class="note">${c[3]}</div>` : ''}</div>`).join('');
    $('#sign-note').textContent = m.note;
  }
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showSign(b.dataset.k); });
  showSign('delegate');

  /* 6) 인계 점검표 */
  const chk = $('#chk'); let st = store.get('handoverChk', []);
  function drawChk() {
    chk.innerHTML = G.checklist.map((t, i) => `<li><label><input type="checkbox" data-i="${i}" ${st.includes(i) ? 'checked' : ''}><span>${i + 1}. ${t}</span></label></li>`).join('');
    sumChk();
  }
  function sumChk() {
    const n = st.length, all = G.checklist.length;
    $('#chk-bar').style.width = (n / all * 100) + '%';
    $('#chk-sum').textContent = `${all}개 중 ${n}개 확인`;
  }
  chk.addEventListener('change', e => {
    const i = +e.target.dataset.i; st = e.target.checked ? st.concat(i) : st.filter(x => x !== i);
    store.set('handoverChk', st); sumChk();
  });
  $('#chk-reset').addEventListener('click', () => { st = []; store.set('handoverChk', st); drawChk(); });
  drawChk();

  /* 7) 질의응답 */
  const cats = ['전체'].concat([...new Set(G.qa.map(q => q[0]))]);
  let cat = '전체';
  $('#qa-f').innerHTML = cats.map(c => `<button type="button" class="btn" data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  $('#qa-f').classList.add('seg');
  function drawQA() {
    const q = $('#qa-q').value.trim().toLowerCase();
    const list = G.qa.map((x, i) => ({ x, n: i + 1 })).filter(o => (cat === '전체' || o.x[0] === cat) && (!q || (o.x[1] + o.x[2]).toLowerCase().includes(q)));
    $('#qa-c').textContent = `${list.length}개 질문`;
    $('#qa-list').innerHTML = list.length ? list.map(o => `<details class="qa" data-n="${o.n}"><summary><span class="n">${o.n}</span><span>${esc(o.x[1])}</span></summary><div class="a"><p>${esc(o.x[2])}</p>${o.x[3].length ? G.laws.apply(null, o.x[3].map(r => L(r[0], r[1], r[2]))) : ''}<p class="note">분류: ${o.x[0]}</p></div></details>`).join('')
      : '<p class="empty">찾는 질문이 없습니다. 다른 낱말로 검색해 보세요.</p>';
  }
  $('#qa-f').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $('#qa-f').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); drawQA(); });
  $('#qa-q').addEventListener('input', drawQA);
  drawQA();
  G.qaReset = () => { cat = '전체'; $('#qa-q').value = ''; $('#qa-f').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.c === '전체' ? 'true' : 'false')); drawQA(); };

  /* 8) 주소 해시로 이동 */
  function goHash() { const h = location.hash.slice(1); if (h) { const el = document.getElementById(h); if (el) el.scrollIntoView(); } }
  window.addEventListener('hashchange', goHash);
  if (location.hash) setTimeout(goHash, 50);
}
