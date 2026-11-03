# build-2611-07 · 수출입통관 업무 대시보드 (물품설명서 작성 자동화 포함)

생성형 AI 업무자동화 전문가과정 **2차수** 수강생 프로젝트 07 — 기획 최창섭.

**바로 쓰기: https://aebonlee.github.io/build-2611-07/** (물품설명서) · **대시보드: https://aebonlee.github.io/build-2611-07/dashboard.html** · 자료 목록: https://aebonlee.github.io/build-2611-07/library.html

부품 정보를 입력하거나 엑셀로 여러 건 올리면 품목분류 질의용 물품설명서 네 칸
(구조·형태 / 기능 및 용도 / 성분 및 제조공정 / 품목분류 의견) 초안을 만들고, 필수 항목 누락을 짚습니다.
HS 코드는 후보로만 적고 관세율 수치는 싣지 않습니다. 최종 판단은 담당자가 합니다.
AI(OpenAI·Anthropic)는 선택 사항이며, 키가 없어도 규칙 초안이 만들어집니다.
파일은 브라우저 안에서만 처리하며 서버로 올라가지 않습니다.

| 파일 | 역할 |
|---|---|
| `js/engine.js` | 엔진(입력 정리·누락 점검·HS 후보·초안 문장·문체·AI 요청/응답 정리·내보내기 표) — 판정은 전부 여기 |
| `js/app.js` | 물품설명서 화면 |
| `js/customs.js` | (v1.1) 대시보드 엔진 — 열 짝짓기·값 정리·집계·전년 동기·FTA·환급·오류 지표·엑셀 표·자료 목록 규칙 |
| `dashboard.html` · `js/dash.js` · `css/dash.css` | (v1.1) 대시보드 화면(KPI·SVG 그래프·표) |
| `library.html` · `js/library.js` | (v1.1) 통관 서식·업무 매뉴얼 자료 목록 |
| `samples/` · `tools/make-samples.mjs` | (v1.1) 예제 엑셀 4종(가짜 데이터)과 만드는 스크립트 |
| `test/logic.test.js` | 규칙 테스트 `node test/logic.test.js` |
| `test/smoke.browser.js` | 화면 연기 테스트(playwright) |
| `CLAUDE.md` | 작업 지시서 + 기획서 원문 |

예제 데이터(가짜 굴착기 부품 3건)는 실제 사내 데이터가 아닙니다.

## 수출입통관 업무 대시보드 (v1.1)

ERP·환급프로그램·관세청에서 내려받은 엑셀을 올리면 수출입 통관 실적(본부·국가·업체·HS 4단위, 수입 관세부담율, 수출 전년 동기 대비), FTA 활용률·절감액, 본부별 월별 관세환급, 수출입 오류점수를 탭 4개에 모읍니다.
열 이름이 달라도 같은 뜻 낱말로 찾고, 못 찾은 필수 열은 화면에서 고릅니다. 매일 다시 올리면 갱신되고, 올린 날짜와 데이터 기간을 함께 보입니다. 탭별 집계는 엑셀로 내보냅니다.
유니패스 입항 정보 추적·메일 자동 발송은 외부 시스템 접속이 필요해 이번 판에서 뺐습니다.

```sh
node test/logic.test.js                 # 판정 222 (v1.0 91 + v1.1 131)
node test/smoke.browser.js              # 화면 77 (v1.0 23 + v1.1 54), playwright 필요
node tools/make-samples.mjs             # samples/ 예제 엑셀 4종 다시 만들기
```

예제 엑셀(가짜 본부·업체, 2024-01~2025-10)은 실제 사내 데이터가 아닙니다.

## 기획서 · 버전

- 사이트 「기획서」 페이지: https://aebonlee.github.io/build-2611-07/plan.html — 워드 판 내려받기
- 워드 판: `docs/기획서/build-2611-07_최창섭_물품설명서작성자동화_기획서_v<버전>.docx` (버전마다 남김)
- 원본: `docs/plan.json` → 생성기 `build-2611-00/tools/plandoc/make_plan.py` 로 워드·그림·plan.html·CHANGELOG.md 를 다시 만든다
- 버전을 올릴 때: `plan.json` 의 `version` 을 바꾸고 `versions` 맨 앞에 바뀐 점을 적은 뒤 생성기를 다시 돌린다
