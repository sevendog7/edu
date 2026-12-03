/* 법령 링크 도우미: 국가법령정보센터 조문 바로가기 */
window.G = { sections: [] };
(function () {
  var NAMES = {
    '영': '행정업무의 운영 및 혁신에 관한 규정',
    '규칙': '행정업무의 운영 및 혁신에 관한 규정 시행규칙'
  };
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v7H3V3h7"/></svg>';
  /* key: '영' | '규칙' | 법령 정식 명칭, art: 조 번호(숫자 또는 '63조의2'), detail: 항·호 표시 */
  G.law = function (key, art, detail) {
    var full = NAMES[key] || key;
    var path = full.replace(/\s/g, '');
    var jo = art ? '제' + String(art).replace(/^제/, '').replace(/조?$/, '') + '조' : '';
    if (/조의/.test(String(art))) jo = '제' + String(art).replace(/^제/, '');
    var url = 'https://www.law.go.kr/법령/' + path + (jo ? '/' + jo : '');
    var short = NAMES[key] ? key : '「' + full + '」';
    var label = short + (jo ? ' ' + jo : '') + (detail || '');
    return '<a class="law" href="' + encodeURI(url) + '" target="_blank" rel="noopener">' + label + ICON + '</a>';
  };
  G.laws = function () {
    return '<div class="laws">' + Array.prototype.slice.call(arguments).join('') + '</div>';
  };
  G.add = function (s) { G.sections.push(s); };
})();
