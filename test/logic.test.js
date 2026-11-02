/* 규칙 고정 — node test/logic.test.js
 * 이 도구의 값어치는 「빠진 것을 빠졌다고 말하고, HS 를 단정하지 않고, 세율을 싣지 않는 것」에 있다.
 * 손으로 정한 기대값과 대조한다. AI 는 부르지 않는다. */
'use strict';
var D = require('../js/engine.js');
var passed = 0, failed = 0;
function ok(c, label, detail) { if (c) passed++; else { failed++; console.log('  X ' + label + (detail ? '\n      ' + detail : '')); } }
function eq(g, w, label) { ok(JSON.stringify(g) === JSON.stringify(w), label, '기대: ' + JSON.stringify(w) + '  실제: ' + JSON.stringify(g)); }
function has(t, s, label) { ok(String(t).indexOf(s) >= 0, label, '「' + s + '」 없음: ' + String(t).slice(0, 160)); }
function not(t, s, label) { ok(String(t).indexOf(s) < 0, label, '「' + s + '」 있음'); }

// 칸 이름
eq(D.mergeLabels({}).opinion, '품목분류 의견', '기본 칸 이름');
eq(D.mergeLabels({ opinion: '  세번 의견 ' }).opinion, '세번 의견', '칸 이름 바꾸기');
eq(D.mergeLabels({ structure: '' }).structure, '물품의 구조·형태', '빈 칸 이름은 기본값으로');

// 열 이름 별칭
eq(D.fieldOf('부품명'), 'name', '부품명 → 품명');
eq(D.fieldOf('Part No'), 'model', 'Part No → 모델·품번');
eq(D.fieldOf('HS 코드'), 'hs', 'HS 코드 → HS 후보');
eq(D.fieldOf('적용 기종'), 'machine', '적용 기종 → 적용 장비');
eq(D.fieldOf('담당자'), null, '모르는 열');

// 입력 정리 — 빈 줄은 넘기고, 모르는 열은 알린다
var n = D.normalize([{ 부품명: ' 핀 ', 담당자: '홍길동' }, { 부품명: '', 담당자: '' }, { 품명: '부싱', 관리번호: 'K-9' }]);
eq(n.items.length, 2, '빈 줄 제외 2건');
eq(n.items[0].name, '핀', '앞뒤 공백 정리');
eq(n.items[0].id, 'P-01', '관리번호 없으면 붙인다');
eq(n.items[1].id, 'K-9', '관리번호는 입력값 우선');
eq(n.items[1].row, 4, '엑셀 행 번호 기억');
ok(n.issues.some(function (s) { return s.indexOf('「담당자」') >= 0; }), '모르는 열 알림');
ok(D.normalize([]).issues.length === 1, '빈 파일 알림');

// HS 후보
var h = D.parseHS('8431.49, 7325.99 또는 8431499090');
eq(h.list.map(function (c) { return c.display; }), ['8431.49', '7325.99', '8431.49-9090'], 'HS 세 가지 표기 읽기');
eq(h.list[2].level, 'HSK', '10자리는 HSK');
eq(D.parseHS('8431').list[0].level, '호', '4자리는 호');
eq(D.parseHS('84314, 7700.10, 9999.00, 철판').bad, ['84314', '7700.10', '9999.00', '철판'], '자리수·없는 류·글자는 거른다');
eq(D.parseHS('8431.49; 8431.49').list.length, 1, '같은 후보 중복 제거');

// 조사
eq(D.josa('투스', '으로서', '로서'), '투스로서', '받침 없음 → 로서');
eq(D.josa('베어링', '으로서', '로서'), '베어링으로서', '받침 → 으로서');
eq(D.josa('실린더 레일', '으로서', '로서'), '실린더 레일로서', 'ㄹ 받침 → 로서');
eq(D.josa('HX-220', '이', '가'), 'HX-220이', '숫자 0 은 받침(영)');
eq(D.josa('Pin', '이', '가'), 'Pin(이)가', '한글 아님 → 겸용');

// 예제 — 경고 없이 읽히고, 3건 중 1건은 일부러 제조공정이 비어 있다
var smp = D.normalize(D.sample());
eq(smp.issues, [], '예제 경고 없음');
eq(smp.items.length, 3, '예제 3건');
var checks = smp.items.map(D.check);
eq(checks.map(function (c) { return c.ok; }), [true, true, false], '셋째 건만 누락');
eq(checks[2].missing, ['제조공정'], '누락 항목 = 제조공정');
ok(checks[2].warns.some(function (w) { return w.indexOf('하나뿐') >= 0; }), 'HS 후보 1개 경고');
ok(!checks[0].warns.some(function (w) { return w.indexOf('전용·범용') >= 0; }), '전용이라고 적으면 전용 여부 경고 없음');
ok(checks[1].warns.some(function (w) { return w.indexOf('전용·범용') >= 0; }), '전용 여부 미기재 경고');

// 누락 점검 — 필수 9칸
var empty = D.check({ id: 'X' });
eq(empty.missing.length, 9, '빈 부품은 필수 9칸 누락');
eq(D.check({ name: 'a', model: 'b', machine: 'c', material: 'd', structure: '긴 원통 모양의 구조체', function: '기름을 보내는 일', use: 'e', process: 'f', hs: '철판' }).missing, ['HS 후보'], 'HS 를 못 읽으면 누락으로 센다');
ok(D.check({ basis: '기본세율 8% 적용 예상' }).warns.some(function (w) { return w.indexOf('관세율') >= 0; }), '메모의 세율 경고');
ok(!D.check({ composition: '크롬 1.2%' }).warns.some(function (w) { return w.indexOf('관세율') >= 0; }), '성분 % 는 세율이 아니다');

// 초안
var d0 = D.draft(smp.items[0]);
eq(d0.sections.map(function (s) { return s.label; }), ['물품의 구조·형태', '기능 및 용도', '성분 및 제조공정', '품목분류 의견'], '네 칸 순서');
eq(d0.holes, [], '다 채운 부품은 빈칸 없음');
has(d0.sections[0].text, '22톤급 유압 굴착기에 사용되는 버킷 투스(Bucket Tooth)입니다.', '구조 첫 문장');
has(d0.sections[2].text, '용해 → 주조', '공정 화살표 유지');
has(d0.sections[3].text, '버킷 투스로서', '의견 조사');
has(d0.sections[3].text, '후보 1: 8431.49', 'HS 후보 1');
has(d0.sections[3].text, '후보 2: 7325.99', 'HS 후보 2');
has(d0.sections[3].text, '서로 다른 류(제84류·제73류)', '다른 류 경고 문장');
has(d0.sections[3].text, '제84류 후보가 있으므로', '제16부 주 2 검토 안내');
has(d0.sections[3].text, '최종 품목분류는 담당자 검토', '최종 판단은 담당자');
eq(D.lint(d0.sections[3].text), [], '규칙 의견은 단정·세율 검사에 걸리지 않는다');
var d1 = D.draft(smp.items[1]);
not(d1.sections[3].text, '서로 다른 류', '같은 류 후보면 다른 류 문장 없음');
var d2 = D.draft(smp.items[2]);
eq(d2.holes, ['제조공정'], '빈칸 = 제조공정');
has(d2.sections[2].text, '[확인 필요: 제조공정]', '빈칸 표시를 문장에 남긴다');
not(d2.sections[2].text, '제조사는', '없는 제조사를 지어내지 않는다');
var dx = D.draft({ id: 'Z', name: '핀' });
has(dx.sections[3].text, '[확인 필요: HS 후보]', 'HS 없으면 빈칸');
eq(D.draft(smp.items[0], { opinion: '세번 검토 의견' }).sections[3].label, '세번 검토 의견', '바꾼 칸 이름이 초안에 쓰인다');
has(D.draft({ name: 'a', function: '작동유를 실린더로 보내는 역할을 함.' }).sections[1].text, '보내는 역할을 함.', '문장으로 적은 기능은 그대로 쓴다');
has(D.draft({ name: 'a', process: '절단>용접>도장' }).sections[2].text, '절단 → 용접 → 도장 순서로', '> 를 화살표로');

// 문체
eq(D.detectStyle(D.sampleExample()).style, 'ham', '개조식 예시 → ham');
eq(D.detectStyle('본 물품은 롤러이다. 하중을 지지한다.').style, 'ida', '평서 예시 → ida');
eq(D.detectStyle('본 물품은 롤러입니다. 하중을 지지합니다.').style, 'nida', '존댓말 예시 → nida');
eq(D.detectStyle('').style, 'nida', '예시 없으면 존댓말');
var ham = D.applyStyle(d0, 'ham'), ida = D.applyStyle(d0, 'ida');
ok(ham.sections.every(function (s) { return !/니다/.test(s.text); }), '개조식 변환 뒤 「니다」 없음', ham.sections.map(function (s) { return s.text; }).join(' ').match(/\S*니다/g));
ok(ida.sections.every(function (s) { return !/니다/.test(s.text); }), '평서 변환 뒤 「니다」 없음');
has(ham.sections[0].text, '버킷 투스(Bucket Tooth)임.', '입니다 → 임');
has(ida.sections[2].text, '순서로 이루어진다.', '이루어집니다 → 이루어진다');
eq(D.convertStyle('필요가 있습니다.', 'ham'), '필요가 있음.', '있습니다 → 있음');
eq(D.convertStyle('그대로 둡니다', 'nida'), '그대로 둡니다', 'nida 는 바꾸지 않는다');

// 세율·단정 거르기
var sr = D.scrubRates('본 물품의 관세율은 8%로 예상됩니다. 크롬 1.2%를 함유합니다.');
eq(sr.removed, 1, '세율 문장의 수치만 지운다');
has(sr.text, '[관세율 수치 삭제]', '삭제 표시');
has(sr.text, '크롬 1.2%', '성분 % 는 남긴다');
ok(D.lint('제8431.49호로 분류됩니다.').length === 1, '단정 표현 짚기');

// AI 요청·응답(실제 호출 없이)
var pr = D.buildPrompt(smp.items[0], d0, '예시 문장임.', {});
has(pr.system, '관세율 수치를 쓰지 마세요', '프롬프트: 세율 금지');
has(pr.user, '[과거 작성 사례 — 문체 참고만]', '프롬프트: 문체 예시 칸');
not(D.buildPrompt(smp.items[0], d0, '', {}).user, '과거 작성 사례', '예시 없으면 칸 생략');
var ro = D.buildRequest('openai', 'k1', pr), ra = D.buildRequest('anthropic', 'k2', pr);
eq([ro.url, ro.body.model, ro.headers.Authorization], ['https://api.openai.com/v1/chat/completions', 'gpt-4o-mini', 'Bearer k1'], 'OpenAI 요청');
eq([ra.url, ra.body.model, ra.headers['x-api-key'], ra.headers['anthropic-version'], ra.headers['anthropic-dangerous-direct-browser-access']],
  ['https://api.anthropic.com/v1/messages', 'claude-haiku-5-5', 'k2', '2023-06-01', 'true'], 'Anthropic 요청');
eq(D.extractText('openai', { choices: [{ message: { content: 'A' } }] }), 'A', 'OpenAI 응답 글');
eq(D.extractText('anthropic', { content: [{ type: 'text', text: 'B' }, { type: 'tool_use' }] }), 'B', 'Anthropic 응답 글');
var ai = D.parseAIReply('다음과 같습니다.\n```json\n{"sections":{"structure":"구조 문장","opinion":"관세율은 8%입니다. 제8431호로 확정됩니다."},"missing":["치수"]}\n```');
eq(ai.sections.structure, '구조 문장', 'AI 답 JSON 꺼내기');
not(ai.sections.opinion, '8%', 'AI 답의 세율 삭제');
ok(ai.warns.some(function (w) { return w.indexOf('단정') >= 0; }), 'AI 답의 단정 표현 경고');
eq(ai.missing, ['치수'], 'AI 가 짚은 누락');
ok(!!D.parseAIReply('JSON 없음').error, 'JSON 없으면 오류');

// 내보내기
var entries = smp.items.map(function (it) { return { item: it, sections: D.draft(it).sections, check: D.check(it) }; });
var rows = D.sheetRows(entries, {});
eq(rows.length, 4, '엑셀: 머리줄 + 3건');
eq(rows[0][4], 'HS 후보(검토 필요)', '엑셀: HS 머리말에 검토 필요');
eq(rows[3][rows[0].indexOf('누락 항목')], '제조공정', '엑셀: 누락 항목 열');
eq(rows[1][rows[0].indexOf('작성 구분')], '규칙 초안', '엑셀: 작성 구분');
entries[0].sections = entries[0].sections.map(function (s, i) { return i ? s : Object.assign({}, s, { source: 'ai' }); });
eq(D.sheetRows(entries, {})[1][rows[0].indexOf('작성 구분')], 'AI 초안 반영 — 검토 필요', '엑셀: AI 반영 구분');
var html = D.printHTML(entries, { title: '물품 설명서(질의용)' });
eq((html.match(/<article/g) || []).length, 3, '인쇄: 3건');
has(html, '물품 설명서(질의용)', '인쇄: 바꾼 제목');
has(html, 'AI 초안 반영 — 검토 필요', '인쇄: AI 표시');
has(html, '누락 1건', '인쇄: 누락 표시');
not(D.printHTML([{ item: { id: '<b>' }, sections: [], check: { missing: [], warns: [] } }], {}), '<b>', '인쇄: HTML 이스케이프');

console.log('\n통과 ' + passed + ' · 실패 ' + failed);
process.exit(failed ? 1 : 0);
