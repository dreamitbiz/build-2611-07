# build-2611-07 · 물품설명서 작성 자동화

생성형 AI 업무자동화 전문가과정 **2차수** 수강생 프로젝트 07 — 기획 최창섭.

**바로 쓰기: https://aebonlee.github.io/build-2611-07/**

부품 정보를 입력하거나 엑셀로 여러 건 올리면 품목분류 질의용 물품설명서 네 칸
(구조·형태 / 기능 및 용도 / 성분 및 제조공정 / 품목분류 의견) 초안을 만들고, 필수 항목 누락을 짚습니다.
HS 코드는 후보로만 적고 관세율 수치는 싣지 않습니다. 최종 판단은 담당자가 합니다.
AI(OpenAI·Anthropic)는 선택 사항이며, 키가 없어도 규칙 초안이 만들어집니다.
파일은 브라우저 안에서만 처리하며 서버로 올라가지 않습니다.

| 파일 | 역할 |
|---|---|
| `js/engine.js` | 엔진(입력 정리·누락 점검·HS 후보·초안 문장·문체·AI 요청/응답 정리·내보내기 표) — 판정은 전부 여기 |
| `js/app.js` | 화면 |
| `test/logic.test.js` | 규칙 테스트 `node test/logic.test.js` |
| `test/smoke.browser.js` | 화면 연기 테스트(playwright) |
| `CLAUDE.md` | 작업 지시서 + 기획서 원문 |

예제 데이터(가짜 굴착기 부품 3건)는 실제 사내 데이터가 아닙니다.

## 기획서 · 버전

- 사이트 「기획서」 페이지: https://aebonlee.github.io/build-2611-07/plan.html — 워드 판 내려받기
- 워드 판: `docs/기획서/build-2611-07_최창섭_물품설명서작성자동화_기획서_v<버전>.docx` (버전마다 남김)
- 원본: `docs/plan.json` → 생성기 `build-2611-00/tools/plandoc/make_plan.py` 로 워드·그림·plan.html·CHANGELOG.md 를 다시 만든다
- 버전을 올릴 때: `plan.json` 의 `version` 을 바꾸고 `versions` 맨 앞에 바뀐 점을 적은 뒤 생성기를 다시 돌린다
