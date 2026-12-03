/* 전체 검색: 본문 카드·표·단계·질의응답·기안문 도해를 한꺼번에 찾기 */
{
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().replace(/[\s.,·ㆍ:;!?"'“”‘’()\[\]「」｢｣<>\-~∼/]/g, '');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 */ } }
  };

  /* 같은 뜻 다른 말: 입력한 말에 이 말들도 함께 찾음 */
  const SYN = {
    '직인': ['관인'], '도장': ['관인', '인영'], '청인': ['관인'], '공인': ['관인'],
    '위임전결': ['전결'], '직무대리': ['대결'], '권한대행': ['대결'], '부재': ['대결'],
    '인수인계': ['인계'], '인계인수': ['인계'], '전보': ['인계'], '발령': ['인계'],
    '선람': ['공람'], '문서번호': ['등록번호'], '생산번호': ['등록번호'], '접수번호': ['등록번호'],
    '첨부': ['붙임'], '첨부파일': ['붙임'], '끝표시': ['끝'], '이하빈칸': ['빈칸'],
    '서명란': ['서명'], '결재란': ['서명'], '공무직': ['공무원이 아닌'], '기간제': ['공무원이 아닌'],
    '보도자료': ['보도'], '실명제': ['실명'], '날짜표기': ['날짜'], '시간표기': ['시간'],
    '맞춤법': ['표기'], '띄어쓰기': ['띄'], '반려': ['반송'], '되돌려': ['반송'],
    '수정': ['고치'], '정정': ['고치'], '오류': ['고치'], '내부결재': ['내부결재'],
    '홈페이지': ['누리집'], '게시판': ['게시'], '메일': ['전자우편'], '이메일': ['전자우편'],
    '온나라': ['업무관리시스템', '온나라'], '빠짐': ['빠진', '빠졌', '누락'], '누락': ['누락', '빠진'],
    '색': ['색', '빨간'], '색깔': ['색', '빨간'], '크기': ['크기', 'cm'], '위치': ['위치', '찍는'],
    '고치기': ['고치', '수정'], '틀린': ['고치', '틀린'], '언제': ['때', '시기']
  };
  const POPULAR = ['전결', '대결', '관인생략', '끝 표시', '경유', '공람', '등록번호', '인계인수', '공무직', '반송', '날짜', '붙임'];

  /* 1) 색인 만들기 */
  const IDX = [];
  let seq = 0;
  const secTitle = el => { const s = el.closest('section.sec'); return s ? s.querySelector('h2').textContent : '기안문 구조'; };
  function headOf(el) {
    if (el.matches('tr')) { const c = el.cells[0]; const t = el.closest('table'); el._h = true; return headOf(t) + ' › ' + (c ? c.textContent.trim() : ''); }
    const own = el.querySelector(':scope > h4, :scope > summary');
    if (own) return own.textContent.replace(/^\d+/, '').trim();
    let p = el; const wrap = el.closest('.wrap');
    while (p && p !== wrap) {
      let s = p.previousElementSibling;
      while (s) { if (s.matches('h3.t')) return s.textContent.trim(); s = s.previousElementSibling; }
      p = p.parentElement;
    }
    return secTitle(el);
  }
  function addEl(el, kind) {
    if (!el.id) el.id = 'f' + (++seq);
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const parts = []; let nd;
    while ((nd = tw.nextNode())) parts.push(nd.nodeValue);
    const text = parts.join(' ').replace(/\s+/g, ' ').replace(/ ([.,)])/g, '$1').trim();
    if (text.length < 4) return;
    const sec = secTitle(el), head = headOf(el);
    IDX.push({ id: el.id, kind, sec, head, text, n: norm(sec + ' ' + head + ' ' + text), nh: norm(head.split(' › ').pop()) });
  }
  document.querySelectorAll('#sections .card').forEach(el => { if (!el.querySelector('#lint-in,#sign-seg,#chk')) addEl(el, '설명'); });
  document.querySelectorAll('#sections .tbl tbody tr').forEach(el => addEl(el, '표'));
  document.querySelectorAll('#sections .flow').forEach(el => addEl(el, '절차'));
  document.querySelectorAll('#sections .warn, #sections .tip, #sections .concl').forEach(el => addEl(el, '요점'));
  document.querySelectorAll('#sections p.note').forEach(el => { if (!el.closest('.card,.warn,.tip,details')) addEl(el, '참고'); });
  document.querySelectorAll('#sections details.qa').forEach(el => { if (!el.closest('#qa-list')) addEl(el, '점검'); });
  const Z = G.zones(G.law);
  Object.keys(Z).forEach(k => {
    const z = Z[k]; const text = (z.p + ' ' + z.li.join(' ')).replace(/<[^>]+>/g, '');
    IDX.push({ zone: k, kind: '도해', sec: '기안문 구조', head: z.t, text, n: norm('기안문 구조 ' + z.t + ' ' + text), nh: norm(z.t) });
  });
  /* 질의 목록은 분류 필터에 따라 다시 그려지므로, 원본 데이터로도 색인 */
  G.qa.forEach((q, i) => {
    const text = q[1] + ' ' + q[2];
    IDX.push({ qa: i + 1, kind: '질의', sec: '자주 묻는 질문', head: q[1], text, n: norm(text), nh: norm(q[1]) });
  });

  const SECS = [...new Set(IDX.map(x => x.sec))];

  /* 2) 찾기 */
  const END = /(에서는|에서|으로는|으로|하는법|하는방법|방법은|방법|할때|하면|하나요|인가요|되나요|어떻게|은|는|이|가|을|를|의|에|로|와|과|도|만)$/;
  function stem(t) { const n = norm(t); const s = n.replace(END, ''); return s.length >= 2 && s !== n ? s : null; }
  function terms(q) {
    return q.split(/\s+/).filter(Boolean).map(t => {
      const st = stem(t);
      const key = SYN[t] ? t : (st && SYN[st] ? st : norm(t));
      const alts = [st || norm(t)].concat((SYN[key] || []).map(norm));
      return [...new Set(alts.filter(Boolean))];
    }).filter(a => a.length);
  }
  function search(q, sec) {
    const ts = terms(q); if (!ts.length) return [];
    const whole = norm(q);
    const out = [];
    IDX.forEach(x => {
      if (sec && x.sec !== sec) return;
      let score = 0;
      for (const alts of ts) {
        let hit = 0;
        for (const a of alts) {
          if (x.nh.includes(a)) hit = Math.max(hit, 6);
          else if (x.n.includes(a)) hit = Math.max(hit, 2 + Math.min(3, x.n.split(a).length - 1));
        }
        if (!hit) return;
        score += hit;
      }
      if (whole.length > 1 && x.n.includes(whole)) score += 4;
      if (x.kind === '질의') score += 0.5;
      out.push({ x, score });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, 60);
  }

  /* 3) 발췌문과 강조 */
  function snippet(text, ts) {
    const words = ts.flat();
    let pos = -1, len = 0;
    /* 정규화 전 원문에서 위치 찾기: 글자 사이 공백·기호 허용 */
    const rx = words.map(w => w.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s.,·:()\\-]*'));
    const re = rx.length ? new RegExp(rx.join('|'), 'gi') : null;
    if (re) { const m = re.exec(text); if (m) { pos = m.index; len = m[0].length; } }
    let start = Math.max(0, pos - 40), end = Math.min(text.length, (pos < 0 ? 0 : pos + len) + 90);
    if (pos < 0) { start = 0; end = Math.min(text.length, 120); }
    let s = text.slice(start, end);
    let html = esc(s);
    if (re) html = esc(s).replace(new RegExp(rx.join('|'), 'gi'), m => '<mark>' + m + '</mark>');
    return (start > 0 ? '… ' : '') + html + (end < text.length ? ' …' : '');
  }
  const hl = (s, ts) => {
    const words = ts.flat(); if (!words.length) return esc(s);
    const rx = words.map(w => w.split('').map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s.,·:()\\-]*'));
    return esc(s).replace(new RegExp(rx.join('|'), 'gi'), m => '<mark>' + m + '</mark>');
  };

  /* 4) 화면 */
  const dlg = $('#sx'), inp = $('#sx-q'), list = $('#sx-list'), cnt = $('#sx-c'), chips = $('#sx-sec'), sugg = $('#sx-sugg');
  let cur = -1, sec = '', results = [];
  chips.innerHTML = ['전체'].concat(SECS).map(s => `<button type="button" data-s="${esc(s === '전체' ? '' : s)}" aria-pressed="${s === '전체'}">${esc(s.replace(/:.*/, ''))}</button>`).join('');
  function drawSugg() {
    const recent = store.get('sxRecent', []);
    sugg.innerHTML = (recent.length ? `<p class="sx-lab">최근 검색</p><div class="sx-chips">${recent.map(r => `<button type="button" class="sx-k" data-k="${esc(r)}">${esc(r)}</button>`).join('')}<button type="button" class="sx-k sx-clear" id="sx-clear">기록 지우기</button></div>` : '') +
      `<p class="sx-lab">자주 찾는 말</p><div class="sx-chips">${POPULAR.map(r => `<button type="button" class="sx-k" data-k="${esc(r)}">${esc(r)}</button>`).join('')}</div>`;
  }
  function run() {
    const q = inp.value.trim();
    sugg.hidden = !!q;
    if (!q) { list.innerHTML = ''; cnt.textContent = ''; drawSugg(); return; }
    const ts = terms(q);
    results = search(q, sec); cur = -1;
    cnt.textContent = results.length ? `${results.length}건 찾음` : '찾은 결과가 없습니다';
    list.innerHTML = results.length ? results.map((r, i) => `
      <li><button type="button" class="sx-r" data-i="${i}" id="sx-r${i}">
        <span class="sx-meta"><span class="sx-kind">${r.x.kind}</span>${esc(r.x.sec)}</span>
        <span class="sx-h">${hl(r.x.head, ts)}</span>
        <span class="sx-s">${snippet(r.x.text, ts)}</span>
      </button></li>`).join('')
      : `<li class="empty">다른 말로 찾아보세요. 예: ${POPULAR.slice(0, 4).map(esc).join(', ')}</li>`;
  }
  function remember(q) {
    q = q.trim(); if (!q) return;
    const r = store.get('sxRecent', []).filter(x => x !== q); r.unshift(q); store.set('sxRecent', r.slice(0, 8));
  }
  function flash(el) {
    el.classList.remove('sx-flash'); void el.offsetWidth; el.classList.add('sx-flash');
    setTimeout(() => el.classList.remove('sx-flash'), 2200);
  }
  function go(i) {
    const r = results[i]; if (!r) return;
    remember(inp.value); close();
    const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    let el = null;
    if (r.x.zone) { G.showZone(r.x.zone, false); el = document.querySelector(`#doc [data-z="${r.x.zone}"]`); }
    else if (r.x.qa) {
      G.qaReset();
      el = document.querySelector(`#qa-list details[data-n="${r.x.qa}"]`);
      if (el) el.open = true;
    } else el = document.getElementById(r.x.id);
    if (!el) return;
    const d = el.closest('details'); if (d) d.open = true;
    setTimeout(() => {
      const far = Math.abs(el.getBoundingClientRect().top) > innerHeight * 2;
      el.scrollIntoView({ behavior: far ? 'auto' : smooth, block: 'center' }); flash(el);
    }, 60);
  }
  function open(q) {
    if (typeof q === 'string') inp.value = q;
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    run(); inp.focus(); setTimeout(() => inp.focus(), 30);
  }
  function close() { if (dlg.open) { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } } }
  function move(d) {
    if (!results.length) return;
    cur = (cur + d + results.length) % results.length;
    const b = $('#sx-r' + cur); if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); }
  }

  let t; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    if (e.key === 'Enter') { e.preventDefault(); if (results.length) go(Math.max(cur, 0)); }
  });
  list.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (cur <= 0) { cur = -1; inp.focus(); } else move(-1); }
  });
  list.addEventListener('click', e => { const b = e.target.closest('.sx-r'); if (b) go(+b.dataset.i); });
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    sec = b.dataset.s; chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); run();
  });
  sugg.addEventListener('click', e => {
    if (e.target.id === 'sx-clear') { store.set('sxRecent', []); drawSugg(); return; }
    const b = e.target.closest('.sx-k'); if (b) { inp.value = b.dataset.k; run(); inp.focus(); }
  });
  $('#sx-x').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.querySelectorAll('[data-open-search]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(); }));
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !dlg.open && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
  });
  if (location.hash === '#search') open();
  window.addEventListener('hashchange', () => { if (location.hash === '#search') open(); });
  G.openSearch = open;
}
