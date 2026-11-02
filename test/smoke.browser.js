/* 브라우저에 실제로 띄워 화면이 그려지는지 본다 — node test/smoke.browser.js
 * 규칙 테스트가 다 통과해도 app.js 오타 하나면 빈 화면이 된다. playwright 가 없으면 건너뛴다. */
'use strict';
var http = require('http'), fs = require('fs'), path = require('path');
var chromium;
try { chromium = require('playwright').chromium; }
catch (e) { console.log('playwright 가 없어 화면 연기 테스트를 건너뜁니다.'); process.exit(0); }
var ROOT = path.join(__dirname, '..');
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
var srv = http.createServer(function (q, s) {
  var p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(p, function (e, b) { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); });
});
var passed = 0, failed = 0;
function ok(c, label, d) { if (c) passed++; else { failed++; console.log('  X ' + label + (d ? '  ' + d : '')); } }
srv.listen(0, async function () {
  var base = 'http://127.0.0.1:' + srv.address().port + '/';
  var br = await chromium.launch(); var pg = await br.newPage({ viewport: { width: 1280, height: 900 } });
  var errs = []; pg.on('pageerror', function (e) { errs.push(e.message); });
  var outbound = []; pg.on('request', function (r) { if (!r.url().startsWith(base) && !r.url().startsWith('https://api.openai.com/')) outbound.push(r.url()); });
  try {
    await pg.goto(base);
    ok(await pg.isHidden('#s-draft'), '처음에는 초안 영역이 닫혀 있다');
    await pg.click('#btn-sample');
    await pg.waitForSelector('#items tr.pick', { timeout: 5000 });
    ok(await pg.isVisible('#s-draft'), '초안 영역이 열린다');
    ok(await pg.$$eval('#items tr.pick', function (t) { return t.length; }) === 3, '예제 3건 목록');
    ok(await pg.$$eval('#items tr.flag', function (t) { return t.length; }) === 1, '누락 있는 1건 표시');
    ok(await pg.$$eval('#sections textarea.sec-t', function (t) { return t.length; }) === 4, '네 칸 초안');
    var op = await pg.inputValue('#sections textarea[data-sec="opinion"]');
    ok(/후보 1: 8431\.49/.test(op) && /최종 품목분류는 담당자/.test(op), '품목분류 의견에 후보와 담당자 판단 문구', op.slice(0, 80));
    await pg.click('#items tr.flag');
    ok(/제조공정/.test(await pg.textContent('#check')), '누락 건을 누르면 누락 항목이 보인다');
    ok(/\[확인 필요: 제조공정\]/.test(await pg.inputValue('#sections textarea[data-sec="composition"]')), '초안에 빈칸 표시');
    // 문체 — 개조식 사례를 넣으면 …임 으로 바뀐다
    await pg.evaluate(function () { document.querySelectorAll('details.box').forEach(function (d) { d.open = true; }); });
    await pg.click('#btn-ex-sample');
    var st = await pg.inputValue('#sections textarea[data-sec="structure"]');
    ok(/임\./.test(st) && !/니다/.test(st), '사례 문체(…임)를 따른다', st.slice(0, 60));
    // 칸 이름 바꾸기
    await pg.fill('#labels input[data-l="opinion"]', '세번 검토 의견');
    await pg.dispatchEvent('#labels input[data-l="opinion"]', 'change');
    ok(/세번 검토 의견/.test(await pg.textContent('#sections')), '바꾼 칸 이름이 초안에 쓰인다');
    // AI 는 확인 전에는 못 누른다
    await pg.fill('#ai-key', 'test-key');
    ok(await pg.isDisabled('#btn-ai'), '보안 확인 전에는 AI 단추가 꺼져 있다');
    // AI 응답은 가짜로 돌려준다(실제 호출 없음) — 세율이 섞인 답이 걸러지고, 반영해야 들어가는지
    await pg.route('https://api.openai.com/**', function (r) {
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content:
        '{"sections":{"structure":"다듬은 구조 문장임.","opinion":"관세율은 8%임. 후보 검토 필요."},"missing":["호스 내압"],"notes":""}' } }] }) });
    });
    await pg.check('#ai-agree');
    ok(!(await pg.isDisabled('#btn-ai')), '확인하면 AI 단추가 켜진다');
    await pg.click('#btn-ai');
    await pg.waitForSelector('#ai-out .ai-box', { timeout: 5000 });
    var aiText = await pg.textContent('#ai-out');
    ok(/AI 초안 — 검토 필요/.test(aiText) && /호스 내압/.test(aiText), 'AI 답은 검토 필요 표시와 함께 따로 보인다');
    ok(!/8%/.test(aiText), 'AI 답의 세율 수치는 지운다');
    ok(!/다듬은 구조 문장/.test(await pg.inputValue('#sections textarea[data-sec="structure"]')), '반영 전에는 초안이 그대로다');
    await pg.click('#ai-out [data-apply="structure"]');
    ok(/다듬은 구조 문장/.test(await pg.inputValue('#sections textarea[data-sec="structure"]')), '반영하면 그 칸에 들어간다');
    // 인쇄용 양식
    await pg.click('#btn-preview');
    ok(await pg.$$eval('#preview article.doc', function (t) { return t.length; }) === 3, '인쇄용 양식 3건');
    ok(/세번 검토 의견/.test(await pg.textContent('#preview')), '인쇄용 양식에도 바꾼 칸 이름');
    var dl = await Promise.all([pg.waitForEvent('download', { timeout: 5000 }), pg.click('#btn-xlsx')]);
    ok(/물품설명서_초안_.*\.xlsx$/.test(dl[0].suggestedFilename()), '엑셀 내보내기', dl[0].suggestedFilename());
    // 360px 가로 넘침
    await pg.setViewportSize({ width: 360, height: 800 });
    var over = await pg.evaluate(function () { return document.documentElement.scrollWidth - document.documentElement.clientWidth; });
    ok(over <= 0, '360px 에서 가로 넘침 없음', over);
    await pg.evaluate(function () { localStorage.clear(); });
    await pg.goto(base + 'guide.html');
    ok(/칸 이름/.test(await pg.textContent('main')), '사용법 페이지');
  } catch (e) { failed++; console.log('  X 예외: ' + e.message); }
  ok(!errs.length, '페이지 오류 없음', errs.join(' | '));
  ok(!outbound.length, '외부로 나간 요청 없음', outbound.join(' '));
  await br.close(); srv.close();
  console.log('\n화면 통과 ' + passed + ' · 실패 ' + failed);
  process.exit(failed ? 1 : 0);
});
