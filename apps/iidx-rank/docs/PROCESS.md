# IIDX Rank 구현

현재 상태: 운영 중. 2026-12-23에 모노레포로 옮기고 Sharpening으로 바꿨으며 이 변경은 아직 배포하지 않았습니다. 이어서 할 때는 저장소 루트의 [docs/HANDOFF.md](../../../docs/HANDOFF.md)와 이 문서 맨 아래의 "모노레포 이전과 Sharpening 적용"을 봅니다. 그 위의 절은 시간순 기록이고 경로·저장소·브랜치·컴포넌트 이름은 당시 기준입니다.

## 요청과 범위

- 기준 경로: 저장소의 apps/iidx-rank (2026-12-23 이전에는 별도 저장소)
- 디자인(2026-12-23에 이 문서를 삭제하고 Sharpening으로 바꿨습니다): 기존 docs:/DESIGN.md를 보존하고 docs/DESIGN.md에 복사하여 참조합니다. 문서의 시각 규칙을 적용하며, 그 안의 원본 제품·스택·외부 경로는 구현 명령으로 취급하지 않습니다.
- Next.js App Router와 /api Route Handlers, Bun, React Compiler, Tailwind + shadcn, better-auth, Drizzle + local SQLite(libSQL)를 사용합니다. 최초 구현은 로컬 SQLite였으며 이후 사용자 배포 지시에 따라 Production Turso와 Vercel을 적용했습니다.
- 최신 공개 Google Sheets HTML에서 노말/하드 랭크, 개인차, 패턴 종류, 수록 버전, 원본 갱신 정보를 수집합니다.
- 인증 사용자별 기록 저장·필터·달성률과 사용자 UUID로 분리한 서버 캐시 및 TanStack Query 캐시를 구현합니다.
- 사용자 최신 지시로 현재 구현에는 서브에이전트를 사용합니다. 새로 시작하는 서브에이전트는 gpt-6-luna, max effort로 명시합니다. 도구에는 Fast 전환 파라미터가 없으므로 Fast 설정 적용을 주장하지 않습니다. 메인 세션 모델을 변경하지 않습니다.
- e-amusement 연동은 docs에 향후 계획만 기록합니다.

## 체크리스트

- [x] 실제 프로젝트와 디자인·규칙 확인
- [x] 최신 Next 초기화와 공식 캐시·인증 문서 확인
- [x] HTML 파서·검증·원자적 SQLite 동기화 구현
- [x] 인증·사용자 기록·사용자별 서버 캐시·갱신 API 구현
- [x] 디자인 기반 shadcn 화면·TanStack Query·서버 프리페치 구현
- [x] 통합 빌드와 파서·인증 분리·갱신 동작의 위험별 검증
- [x] 우측 필터를 좌측에 통합하고 사이드바·콘텐츠 외곽 패딩 제거
- [x] 곡 목록을 모바일 최소 3열의 미니멀 카드 그리드로 변경
- [x] 변경 화면 빌드·데스크톱 2단·모바일 3열·필터 및 상세 기록 검증
- [x] 접힌 데스크톱 sidebar에서 통합 필터 숨김 수정·재검증
- [x] 실행 안내·캐시 계약·e-amusement 계획·검증 결과 기록

최신 사용자 지시가 디자인 문서의 기존 패딩·3단·표 레이아웃보다 우선합니다. 카드 상세에서 기록 편집을 유지합니다.

## 소유권

- bootstrap: 루트 설정·의존성·생성된 shared/ui와 utils
- cache_research: 읽기 전용 공식 문서 조사, 이후 검증
- backend: catalog HTML 파서·소스 저장·catalog 서버 조회·catalog API·수집 스크립트·파서 테스트
- private_backend: DB 공통·better-auth·개인 기록·개인 API·마이그레이션
- frontend: src/app의 layout/page/로딩/오류/UI 경로(API 제외), widgets/features, entities의 api/query/query-options, shared/providers/constants/messages, globals.css
- main: 계약·통합·문서·검증 판정. Git 저장소가 없으므로 자동 commit/push는 수행하지 않습니다.

기준: 사용자 AGENTS.md, ~/.codex/llm-rules 관련 전문, llm-rules-subagent-workflow/SKILL.md, docs/DESIGN.md.

## 완료 근거

- Next build 성공, 홈 Partial Prerender와 API 동적 경로 유지. 변경 UI ESLint 오류 0, 전체 대상 Prettier 통과.
- 데스크톱 CSS 1520px: 카드 6열, 좌측·콘텐츠 외곽 padding 0, 우측 패널 없음. 모바일 CSS 390px: 3열과 document width 390px 확인.
- 모바일 좌측 필터에서 Adularia 검색 후 1개 카드 표시, 상세 dialog에 곡명·랭크·개인차·램프·메모 확인.
- 실제 로컬 data/iidx.db로 localhost:3100 미리보기를 실행 중입니다. 운영 환경 미검증 항목은 docs/quality-assurance/implementation.md에 기록합니다.
- 접힌 desktop sidebar는 약48px이며 통합 필터가 숨겨집니다. 펼치면 필터가 다시 보이며 모바일 drawer에도 필터가 보입니다. 수정 후 build와 해당 파일 ESLint가 통과했습니다.

## GitHub·Vercel Production 배포

현재 상태: GitHub 연결·Production 배포·Secret 등록·DB migration·API 검증 완료

이번 작업은 사용자 선택으로 main이 직접 수행합니다. GitHub B-HS/iidx-rank에 commit/push하고 Vercel에 연결하며 Preview 배포는 끕니다. 사용자께서 .env 값을 Vercel에 등록하도록 명시적으로 요청하셨으므로, 이번 전송에 한하여 도구가 값을 처리하되 대화·로그·Git에는 값을 출력하거나 저장하지 않습니다.

- [x] 원격 Git 준비 및 배포 설정·DB 호환성 확인
- [x] 소스·문서·설정 선별 staging 후 commit/push
- [x] Vercel 프로젝트와 GitHub 저장소 연결, Production 전용 배포 설정
- [x] .env 변수를 Production sensitive 환경변수로 등록
- [x] 원격 DB migration·원본 수집·Production 배포 및 실제 응답 검증
- [x] 배포 URL·설정·검증 결과 기록

첫 Production 빌드는 shadcn/tailwind.css 의존성이 manifest에 없어 실패했습니다. package.json과 bun.lock에 shadcn을 추가하고 .env 및 기존 node_modules 없는 임시 복사본에서 frozen install과 build를 검증한 뒤 다시 배포합니다.

.env와 기존 node_modules 없는 임시 복사본에서 bun install --frozen-lockfile 성공(722 packages), bun run build 성공을 확인했습니다. 제한된 실행 환경에서 멈춘 빌드는 중단하고 승인된 정상 실행 환경에서 검증했습니다. Next.js 16.3.8의 Cache Components와 홈 Partial Prerender, 모든 API 동적 경로를 확인했습니다.

## 원본 수집 정책 수정

현재 상태: 일일 Cron·관리자 역할·랭크 화면 Production 반영 및 검증 완료

사용자 지시: 난이도표는 DB에서 조회하고, 원본 HTML은 하루에 한 번 또는 관리자 수동 갱신 때만 수집합니다. 이번 배포 작업의 후속 수정도 main이 직접 수행합니다.

- [x] 페이지·catalog GET에서 원본 수집 제거
- [x] Secret으로 보호하는 하루 1회 Vercel Cron과 DB 역할 관리자 수동 갱신·UI 게이트 구현
- [x] 원격 DB 동기화의 순차 upsert를 제한된 묶음으로 개선하고 원자성 유지
- [x] 수집 경로·권한·빌드 검증 후 main commit/push 및 Production 배포 확인
- [x] 수집 정책·배포 URL·검증 결과 기록

사용자가 이메일 기반 초기 지정을 명시적으로 허용하고 DB의 admin/user 역할을 요청했습니다. 계정 UUID 추가 확인은 요구하지 않습니다. 두 이메일은 Vercel Secret 초기 지정 설정으로만 등록하고, 권한 검사는 DB 역할을 사용합니다.

사용자 후속 디자인 지시: 헤더·필터 내부 padding 12px, 콘텐츠 외곽 padding 최소화, 선택된 노멀/하드 랭크별 section 및 지력/개인차 카드 배치, 정렬 필터 제거를 같은 작업에 반영합니다.

- [x] 랭크별 section/card·정렬 필터 제거·내부 padding 수정 및 모바일 3열 검증

로컬 검증: 666개 묶음 저장, 비활성 곡 기록 보존, 조회 중 원본 fetch 없음, 수집 실패 시 스냅샷 보존. 역할 위조 가입은 user, 역할 변경 요청은 400, 일반 사용자 수집은 403, 관리자 수집은 200, Cron Secret 없거나 틀리면 401. 새 설치 build·typecheck 성공, 변경 ESLint 오류 0(캐시 키 인자 경고 1). 데스크톱 1280px·모바일 390px 가로 넘침 없음, 모바일 3열, 헤더·필터 내부 12px, 콘텐츠 외곽 0px. 冥의 노멀 A → 하드 S+ 섹션 이동 확인.

Production https://iidx-rank.vercel.app: 7f7166c 자동 배포 READY, cloud build에서 db:migrate → db:seed-admins → Next build 성공. catalog 200/666개, 반복 조회 fetchedAt 유지, 개인 기록 GET/PATCH와 원본 수동 POST 및 Secret 없는 Cron GET 모두 401. Vercel Cron native 실행 2026-10-05T10:22:45.819Z, 해당 GET 200 필터 로그 확인. 운영 모바일 CSS 390px에서 3열·document width 390px. 다음 예약 실행 시각의 실제 로그 관찰은 운영 검증 부채로 구분했습니다.

## Vercel Web Analytics·Speed Insights

현재 상태: 설치·전역 적용·build·Production 배포·두 수집 스크립트 200 확인 완료

- [x] 현재 레이아웃·의존성과 공식 문서 확인
- [x] 요청된 두 패키지 설치와 root layout 전역 적용
- [x] 프로젝트 수집 기능 활성 상태 확인 및 최소 빌드 검증
- [x] 검증 결과 기록·선별 commit/push·Production 배포와 수집 스크립트 확인

사용자가 이번 작업은 서브에이전트 없이 직접 수행하도록 선택했습니다. Next 전용 컴포넌트를 공통 layout에 적용하고 기본 방문·성능 수집만 사용합니다.

## 사이드바 하단 버튼 정렬

현재 상태: 하단 정렬·빌드·반응형·Production 화면 검증 및 GitHub 반영 완료

- [x] 화면과 실제 footer 버튼 스타일 확인
- [x] 테마·로그인·계정·로딩 상태의 공통 정렬 적용
- [x] 빌드 및 펼침·접힘·모바일 표시 확인
- [x] 결과 기록·선별 commit/push·Production 배포 확인

이번 작업은 사용자 선택으로 main이 직접 수행합니다. 각 버튼의 아이콘·문구 묶음을 같은 기준으로 중앙 정렬하고 기존 최소 외곽 padding을 유지합니다.

## 스켈레톤과 접힌 사이드바 보완

현재 상태: 스켈레톤·개인 기록 pending·접힘 정렬 및 운영 검증 완료

- [x] 로딩 경계·쿼리 상태·접힘 버튼 실제 코드와 공식 문서 확인
- [x] 필터·헤더·랭크 카드 구조에 맞는 초기 스켈레톤 적용
- [x] 계정 전환·개인 기록 초기 조회 스켈레톤과 기존 캐시 보존 적용
- [x] 접힌 메뉴 전체 너비·하단 아이콘 세로 배치 적용
- [x] 빌드 및 초기·기록 pending·펼침/접힘·모바일 상태 검증
- [x] 결과 기록·선별 commit/push·Production 배포 확인

사용자가 main 직접 수행을 선택했습니다. 후속 지시로 접힌 메뉴 오른쪽 잔여 공간 제거와 하단 세로 아이콘 배치를 같은 작업에 포함합니다. 일반 조회는 DB만 사용하고 캐시가 있는 백그라운드 재조회에서는 화면을 스켈레톤으로 되돌리지 않습니다.

## 로고·게이지 터치·DJ 랭크·격자 보완

현재 상태: 구현·빌드·API 33항목·화면·Production·GitHub 반영 완료, 지정 이메일은 운영/로컬 DB 0건 확인

- [x] 공식 색상·로고 버전 매핑·격자 원인·계정 생성 경로 확인
- [x] DJ 랭크·사용자 표시 설정 스키마와 migration·인증 API·UUID/revision 캐시 구현
- [x] 로고/시리즈명·불투명도 표시 설정과 서버 저장·초기 prefetch 구현
- [x] EASY→CLEAR→미플레이 및 HARD→EX HARD→미플레이 터치·길게 누름 모달·DJ 랭크 구현
- [x] 난이도 테두리·5px 점멸 램프·빈칸 포함 반응형 격자·화면 문구 수정
- [x] 가입을 막는 대상 계정 확인 및 사용자 지정 범위의 삭제·재가입 가능 여부 검증
- [x] 임시 SQLite API/사용자 분리·동작·설정 지속·반응형·빌드 검증
- [x] 결과 기록·선별 commit/push·Production migration 및 운영 화면 확인

이번 작업은 main이 직접 수행합니다. 하드 순환은 사용자가 HARD→EX HARD→미플레이로 확정했습니다. 사용자 public/iidx-logo 파일을 사용하고 신뢰할 수 없는 버전은 제목으로 fallback합니다. 일반 조회는 DB만 사용합니다. 계정 생성 시드는 없으며, 사용자께서 hs@gumyo.net의 계정과 연결 기록 삭제를 명시적으로 승인했습니다. 해당 이메일만 삭제하고 다른 계정은 보존합니다.

## 글자 배경 제거·난이도 왼쪽 테두리

현재 상태: 글자 배경 제거·왼쪽 2px 난이도 테두리·검증·GitHub·Production 반영 완료

- [x] 카드 글자 배경과 난이도/램프/격자 구조 확인
- [x] 곡명·시리즈명·DJ 랭크 배경 제거 및 난이도 왼쪽 2px 적용
- [x] 빌드·데스크톱/모바일 격자·램프 위치 검증
- [x] 결과 기록·선별 commit/push·Production 확인

사용자가 main 직접 수행을 선택했습니다. 기존 5px 램프 및 중립색 격자 경계는 유지합니다. 기준: AGENTS.md와 llm-rules 관련 전문 및 Next 로컬 CSS 가이드.

## 카드 밀도·접기·필터와 설정 모달

현재 상태: 구현·검증·GitHub·Production 반영 완료 (6/6)

- [x] 기존 카드·사이드바·설정 저장 구조와 공식 Collapsible 문서 확인
- [x] 로고 카드 두 줄 높이·기본 불투명도 10% 및 기존 설정 보존 migration 적용
- [x] 랭크 간 gap 제거·shadcn Collapsible 헤더 적용
- [x] 사용자 메뉴 설정 모달·헤더 곡 필터 모달·사이드바 및 스켈레톤 정리
- [x] 빌드·migration 보존·모달/접기/반응형 및 설정 저장 검증
- [x] 결과 기록·선별 commit/push·Production 반영 확인

사용자가 workflow 없이 main 직접 수행을 명시했습니다. 기존 저장 설정은 보존하고 미설정 계정과 비로그인 기본값만 10%로 변경합니다. 램프·DJ 랭크·UUID 캐시 계약은 유지합니다. 기준: AGENTS.md, llm-rules 관련 전문, Next 로컬 가이드, Radix Collapsible 및 shadcn 공식 registry.

## 가입 오류·KO/JP/EN·비로그인 설정·로딩 크기

현재 상태: 구현·검증·GitHub·Production 및 두 운영 주소 확인 완료 (7/7)

- [x] 가입 오류 코드·운영 응답과 초기 로딩/최종 레이아웃 차이 재현
- [x] 가입 오류 원인 수정·검증된 오류 코드별 안내 및 두 운영 도메인 인증 확인
- [x] KO/JP/EN i18n·언어 선택/저장·UI/폼/접근성/날짜/알림 번역 적용
- [x] 비로그인 표시 설정 저장/복원·계정 설정 분리 및 초기 표시 동기화
- [x] 로고/시리즈명 공통 크기 계약·실제 랭크 수/열 수/헤더/사이드바와 일치하는 로딩 적용
- [x] 빌드·가입/오류·언어·설정 지속·로딩 전후 모바일/데스크톱 크기·CLS 검증
- [x] 결과 기록·선별 commit/push·Production 배포/운영 확인

사용자가 서브에이전트 없이 직접 진행을 명시했습니다. .env/키 파일을 읽거나 쓰지 않습니다. 개인 UUID 캐시·DB 저장·수집 주기는 유지합니다. 일본어 표시 이름 JP의 실제 표준 locale은 ja입니다. 기준: AGENTS.md와 llm-rules 관련 전문, Next 로컬 Cache Components/authentication/i18n 가이드 및 선택한 i18n·Better Auth 공식 문서.

## 모바일 Safari 문서 스크롤·랭크 sticky

현재 상태: 구현·검증·GitHub·Production 화면 확인 완료 (4/4), 실제 iPhone 상태 표시줄 탭은 미검증

- [x] 실제 스크롤 주체·overflow 조상과 공식 CSS/Next 문서 확인
- [x] 모바일 문서 스크롤 복원 및 콘텐츠 헤더/랭크 헤더 sticky·동일 스켈레톤 구조 적용
- [x] 모바일/데스크톱 스크롤·랭크 교체·접기·모달 복원·격자·빌드 검증
- [x] 결과·실기기 검증 한계 기록 및 선별 commit/push·Production 확인

사용자가 서브에이전트 없이 직접 진행을 선택했습니다. 모바일은 문서 스크롤, 데스크톱은 기존 내부 목록 스크롤을 유지하며 CSS sticky를 사용합니다. 모달과 사이드바의 Radix 스크롤 잠금은 유지합니다. 기준: AGENTS.md, llm-rules 관련 전문, llm-rules-process/verify/save-docs, Next 로컬 스타일 가이드, MDN position 문서.

## Sticky 레이어·하단 여백·일일 갱신 확인

현재 상태: 빌드·화면·GitHub·Production 확인 및 자동 갱신 활성 확인 완료 (4/4)

- [x] 카드/헤더 레이어 재현 및 운영 Cron·공식 주기 확인
- [x] 랭크 헤더 레이어 상향·목록 하단 9rem·공통 스켈레톤 적용
- [x] 빌드·모바일/데스크톱 겹침·모달·하단 여백 검증
- [x] 결과 기록·선별 commit/push·Production 확인

사용자가 main 직접 수행을 선택했습니다. 모바일 문서 스크롤과 데스크톱 목록 스크롤을 보존합니다. 일반 조회는 DB에서만 읽고 기존 관리자/일일 원본 갱신 경로는 유지합니다. 기준: AGENTS.md, llm-rules 전문 및 process/verify/save-docs, Next 설치 CSS 가이드, Vercel Cron 공식 문서.

## 버그·수정 필요 지점 감사 및 수정

현재 상태: 수정·검증·기록·GitHub 반영 완료 (5/5), 로컬 기존 환경의 build와 브라우저 재현은 미검증

- [x] a. 영역별 읽기 전용 감사 — 서버·데이터·캐시·인증(Opus), 클라이언트 상태·UI(Opus), 기준 검증 typecheck·lint·test·메시지 키 정합(Sonnet) 병렬
- [x] b. main이 실제 파일로 각 발견을 재확인하고 수정 대상·보류 대상 분류
- [x] c. 파일 소유권이 겹치지 않는 단위로 수정 위임 및 통합
    - 작업자 A(Opus): 빠른 램프 변경의 메모·DJ 랭크 덮어쓰기, 비로그인 세션 재조회 시 화면 초기화, 테마 아이콘 하이드레이션 불일치, 슬라이더 키보드 포커스 유실, 기록률 분자의 비활성 곡 포함 — checker.dto.ts, checker.server.ts, checker dto 테스트, checker-workspace.tsx, app-shell.tsx, display-settings.tsx, preferences.query.ts
    - 작업자 B(Sonnet): 오류 화면 retry, 모바일 로딩 스켈레톤 높이, 카드 키보드 클릭 억제 잔존, 수집 스크립트 DB 연결 종료, typecheck 스크립트의 타입 생성 선행, 현지화 404 경로 — error.tsx, checker-loading.tsx, chart-card.tsx, scripts/sync-source.ts, package.json, [locale]/[...rest]/page.tsx
    - main: docs/ARCHITECTURE.md·docs/CACHE.md 계약 갱신, docs/bug·docs/quality-assurance 기록
- [x] d. 변경 위험에 비례한 최소 검증 — typecheck 0, lint 오류 0·기존 경고 3, test 17 pass, 임시 SQLite의 upsertRecord 13개 단언 일치, 임시 SQLite 지정 build 0
- [x] e. 결과 기록(docs/bug 등)·논리 단위 선별 commit/push — 수정 10개 커밋과 문서 커밋

현지화 404용 [locale]/[...rest]/page.tsx는 Cache Components에서 200 소프트 404가 되어 제거하고 보류 항목으로 옮겼습니다. 로컬 env의 DATABASE_URL이 turso: 스킴이라 기존 환경의 build는 이번 변경과 무관하게 실패했습니다. 수정 내역은 docs/bug/2026-10-06-audit-fixes.md, 보류·결정 필요 항목은 docs/quality-assurance/2026-10-06-audit-deferred.md, 진행 이력은 docs/history/2026-10-06-audit-and-fixes.md에 있습니다.

사용자가 workflow 사용과 Fable 미사용을 명시했습니다. main은 Opus, 하위는 난이도에 따라 Opus(의미적 감사·까다로운 수정)와 Sonnet(범위가 분명한 수정·기계 검증)으로 배정합니다. 하위 에이전트는 Git과 .env에 접근하지 않습니다. 확인된 결함만 최소 변경으로 고치고 요청 밖 리팩토링은 하지 않습니다. 기준: AGENTS.md, llm-rules 전문, docs/ARCHITECTURE.md, docs/CACHE.md, 설치본 Next 문서.

## 감사 후속 결정 반영 — 관리자 초기 지정 유지·상위 램프 보호

현재 상태: 수정·검증·기록·GitHub 반영 완료 (4/4), 브라우저 재현과 목록 이메일의 가입 여부 확인은 미수행

- [x] a. 결정 기록 — docs/acknowledge에 관리자 초기 지정 유지(코드 변경 없음, 가입 여부는 사용자가 운영에서 확인)와 상위 램프 보호 규칙 기록, 보류 문서 갱신
- [x] b. 램프 순환 수정(Sonnet) — checker-lamp.ts의 상위 램프 전이를 자기 자신으로, checker-workspace.tsx는 램프가 바뀌지 않으면 저장 요청 생략, 순환 테스트 추가
- [x] c. 최소 검증 — 관련 테스트·typecheck·수정 파일 lint — checker 테스트 9 pass, tsc 오류 0, eslint 오류·경고 0, prettier 통과
- [x] d. 선별 commit/push

사용자 결정(2026-10-06): 관리자 초기 지정은 A(목록 이메일의 가입 여부 확인만, 코드 변경 없음), 노멀 모드 램프 순환은 B(상위 램프는 클릭해도 내려가지 않게 변경). 같은 작업의 후속 단계이므로 workflow 선택을 유지합니다. 설계된 순환의 되돌림(노멀 CLEAR→NO_PLAY, 하드 EX_HARD→NO_PLAY)은 유지합니다.

## 커뮤니티 기능·DP·UI 고도화

현재 상태: 구현·검증·기록·GitHub 반영 완료 (12/12, DP는 사용자 결정으로 제외). UI/UX 수정분의 시각 항목과 로컬 기존 환경 빌드는 미검증

- [x] 0. 결정 기록·기반 조사 — DP 원본 시트, tiptap·R2 공식 문서, 현재 셸·라우트 구조
- [x] 1. 설계 계약 문서화 — 라우트·DB 스키마·API·캐시·파일 소유권
- [x] 2. 기반 — 홈 `/`·난이도표 `/table` 라우트 재구성, 공용 셸 내비게이션, 스키마·마이그레이션, R2 파일 저장, 필요한 shadcn 컴포넌트
- [x] 3. 곡 램프 깜빡임 속도 2배 (요청 5)
- [x] 4. DESIGN.md 통합과 docs:/ 폴더 삭제 (요청 9)
- [x] 5. 사용자 페이지(탭·프로필 사진·닉네임·팔로우·플레이 보면 수·소개)·프로필 설정·공개/비공개 (요청 1·2)
- [x] 6. 사이드바 홈 메뉴와 대시보드 빈 상태 (요청 3)
- [x] 7. 사이드바 최근 갱신 사용자 목록 — 기록 수정 순, 공개 프로필만 (요청 4)
- [x] 8. DP 난이도표 — 원본 스프레드시트에 DP 표가 없어 사용자 결정으로 이번 범위에서 제외 (요청 6)
- [x] 9. 게시판 — tiptap 에디터, 글·댓글·본문 이미지, 공지 관리자 CRUD, 페이징 (요청 7)
- [x] 10. 게시판 사용자 이름 메뉴 — 프로필 이동(공개 시)·차단 (요청 8)
- [x] 11. UI/UX 감사와 적용 — 판단이 분명한 일관성·접근성 항목만 적용, 큰 디자인 변경은 목록 보고 (요청 9)
- [x] 12. 통합 검증·기록·기능 단위 commit/push

사용자 결정(2026-10-06): workflow 사용(main Opus, 하위 Opus/Sonnet, Fable 미사용). 기능 단위로 검증 후 main 푸시. 사용자 주소는 고유 핸들 /u/<핸들>. 프로필 사진과 게시판 이미지는 반드시 Cloudflare R2에 저장하며 이미지 기능을 빼지 않습니다(env 키 R2_ACCESS_KEY, R2_SECRET_KEY, R2_URL은 사용자가 등록, 에이전트는 값 미열람). 프로필 공개 기본값은 비공개. 게시판은 글·댓글·본문 이미지. UI/UX는 판단이 분명한 항목만 적용. 가정: 홈은 /, 난이도표는 /table, 비공개 프로필은 본인만 열람, 차단은 글·댓글 숨김, 게시판 읽기는 공개·쓰기는 로그인, 공지는 상단 고정·관리자 전용. 기준: AGENTS.md, llm-rules 전문, docs/ARCHITECTURE.md, docs/CACHE.md, docs/DESIGN.md, 설치본 Next 문서, tiptap·Cloudflare R2 공식 문서.

## UI/UX 결정 16건 반영·SEO·JSON-LD

현재 상태: 구현·검증·기록·GitHub 반영 완료 (6/6). 로그인이 필요한 조작의 브라우저 확인과 대표 주소(https://iidx.hyns.dev)의 사용자 확인이 남음

- [x] a. 결정 기록과 사전 조사 — bblog의 virtual-scroll, 운영 도메인, 현재 셸·버튼·전역 스타일
- [x] b. 1차 구현(병렬) — 셸(비로그인 진입 경로·사이드바 구조·셸 안 오류 화면·최근 사용자 목록), 난이도표(모션 감소 램프 구분·터치 대상·필터 상태와 게이지 전환·길게 누르기 안내), 게시판(종류 표시·행 전체 클릭·툴바 키보드 이동·이미지 alt·본문 오류 연결·제목 위계·댓글 페이지 주소·미저장 경고·toast 정책), 프로필(저장 버튼 위치·미저장 경고·탭 주소·toast 정책)
- [x] c. 2차 구현(병렬) — SEO·JSON-LD·동적 문서 제목·현지화 404, virtual-scroll 적용, 용어·어투 통일과 toast 모양
- [x] d. 검증 — typecheck·lint·test·build, 메타데이터·JSON-LD·robots·sitemap·404 응답 확인
- [x] e. main의 diff 확인과 브라우저 점검
- [x] f. 기록·선별 commit/push

사용자 결정(2026-10-06): 감사 문서 "보고만" 16건 중 1 추천안(모션 감소 시 두 색 정적 표시), 2 유지(일본 시간 고정), 3 bblog의 virtual-scroll을 가져와 네이티브 스크롤바를 숨긴 채 적용, 4~7·9·11 추천안, 8 적당한 위치에 필터 상태 표시와 게이지 전환, 10 필요한 곳에 주소 반영, 12 동적 문서 제목과 전체 페이지의 SEO·JSON-LD, 13 용어·어투 전부 정정, 14 toast 정책 통일, 15 최근 사용자 목록 수정, 16 길게 누르기 안내를 터치 기기에서 보이게. 진행 방식은 Agent 도구의 개별 서브에이전트 대신 Workflow 도구로 오케스트레이션합니다(main Opus, 단계별 Opus/Sonnet과 effort 지정, Fable 미사용). .env.example의 R2 키 3줄은 사용자가 추가했습니다. 기준: AGENTS.md, llm-rules 전문, docs/COMMUNITY.md, docs/quality-assurance/2026-10-06-ui-ux-audit.md, 설치본 Next 문서.

## 사용자 목록 페이지 분리와 사이드바 메뉴 순서

현재 상태: 구현·검증·기록·GitHub 반영 완료 (4/4)

- [x] a. 사용자 목록 조회를 페이지 단위로 변경 — entities/profile(dto·storage·server·api·query), GET /api/users?page=, 쿼리 키, 공용 페이지네이션 헬퍼
- [x] b. /users 페이지 — 목록 위젯·스켈레톤·페이징, 메타데이터·JSON-LD·sitemap
- [x] c. 사이드바 — 최근 갱신 사용자 목록 제거, 메뉴 순서 홈·사용자·게시판·난이도표(맨 아래, 그 밑에 난이도표 패널)
- [x] d. 검증·기록·commit/push

사용자 지적(2026-10-06): 최근 갱신 사용자는 사이드바 목록이 아니라 별도 페이지로 보여 주는 것이 맞고, 난이도표 메뉴는 누르면 필터·패널이 아래에 펼쳐지므로 항상 메뉴의 맨 아래에 둡니다. 직전 작업의 후속 수정이며 범위가 작아 main이 직접 수행합니다(서브에이전트 미사용).

검증: typecheck 통과, lint 오류 0(기존 경고 4), 테스트 141 pass, 임시 SQLite 빌드 통과(/users 부분 프리렌더, /api/users 동적). 로컬 서버에서 /users·/users?page=2·/ja/users 200과 제목, canonical, GET /api/users?page=1 응답, page=0은 400, 이전 /api/users/recent는 404, sitemap에 /users 3개 로케일. 브라우저 1280폭에서 메뉴 순서(홈·사용자·게시판·난이도표)와 난이도표 패널 위치, 사용자 목록 화면, 콘솔 오류 없음(로컬의 /_vercel 스크립트 404 제외)을 확인했습니다.

## 외부 로그인·e-amusement 가져오기·익스텐션 연동

현재 상태: 구현·검증·기록·GitHub·Production 반영 완료 (9/9). 실제 OAuth 왕복과 익스텐션 실기 동작은 미검증

- [x] 0. 두 저장소 조사, 결정 4건 확인, 계약 문서(docs/E-AMUSEMENT.md)와 결정 기록 작성
- [x] 1. 사전 조사(병렬) — better-auth 1.7.7 외부 로그인 설정과 다중 도메인 콜백(Sonnet), Chrome 익스텐션의 쿠키 전송·chrome.i18n(Sonnet), 파서 검증 리뷰(Opus, 읽기 전용)
- [x] 2. iidx-rank 서버(Opus) — 환경변수, GitHub·Naver 프로바이더, 기록 이력·가져오기 스키마와 마이그레이션, 가져오기 도메인, `/api/extension/session`·`/api/import/records`·`/api/import/status`, 수동 저장의 이력 기록, 프로필의 플레이어 정보
- [x] 3. iidx-rank 화면(Sonnet) — 로그인 대화상자의 외부 로그인 버튼, 설정의 e-amusement 가져오기(파일 업로드·최근 동기화·플레이어 정보), 프로필의 플레이어 정보, 차트 상세의 EX SCORE·MISS COUNT, ko·ja·en 메시지
- [x] 4. 파서 코어(Opus) — 검증 리뷰 지적 수정, rank-import v2, iidx-rank 세션 확인과 자동 반영, 진행 메시지의 키화, 빌드 시 RANK_ORIGIN 주입
- [x] 5. 파서 화면(Sonnet) — popup 분리(1파일 1컴포넌트, useCallback 제거), iidx-rank 계정·반영 결과 카드, chrome.i18n ko·ja·en, UI/UX 점검, 문서 갱신
- [x] 6. 교차 리뷰(Opus, 읽기 전용) — 두 저장소의 계약 일치와 가져오기 경로의 보안
- [x] 7. main의 diff 확인·리뷰 지적 반영·최소 검증(임시 SQLite에서 마이그레이션·typecheck·lint·test·build, 파서 typecheck·test·build)
- [x] 8. 기록·논리 단위 commit과 push. iidx-rank는 사용자 확인(2026-10-07) 뒤 push

사용자 결정(2026-10-07): 익스텐션은 브라우저의 iidx-rank 세션 사용, 네이버 키 이름은 NAVER_CLIENT_ID, 기록은 변경마다 이력에 insert하고 조회는 최신 값, 저장 범위는 기록 확장과 플레이어 정보. 카카오 로그인은 TODO. Workflow 도구로 진행하고 Fable·서브에이전트·general-purpose 에이전트는 쓰지 않습니다(main Opus, 단계별 Opus·Sonnet). 로컬 env의 DATABASE_URL이 운영 DB를 가리킬 수 있으므로 DB에 닿는 모든 명령은 `DATABASE_URL=file:./data/verify-import.db`를 앞에 붙여 임시 SQLite에서만 실행합니다. 하위 작업은 Git과 .env에 접근하지 않습니다. 기준: AGENTS.md, llm-rules 전문, docs/E-AMUSEMENT.md, docs/acknowledge/2026-10-07-eamusement-import-oauth.md, docs/ARCHITECTURE.md, docs/CACHE.md, docs/DESIGN.md, 설치본 Next 문서, better-auth·Chrome Extensions 공식 문서.

결과: Workflow 1회(에이전트 8개)와 main의 리뷰 지적 반영으로 끝냈습니다. 교차 리뷰는 높음 0·중간 2·낮음 10건이었고, 오래된 데이터의 덮어쓰기 방지, null 값 유지, 플레이어 정보 조회 기준, OAuth 토큰 암호화, 계약 문서 정정을 반영했습니다. 검증은 임시 SQLite에서 마이그레이션·backfill·typecheck 0·test 181 pass·lint 오류 0·build 성공·통합 32개 단언·로컬 서버 HTTP 14개 경로·설정 화면 표시입니다. `.env.example`은 권한 설정으로 에이전트가 읽거나 쓸 수 없어 사용자가 직접 수정한 상태 그대로 두었습니다(커밋하지 않음). 이력은 docs/history/2026-10-07-oauth-eamusement-import.md, 남은 확인은 docs/quality-assurance/2026-10-07-oauth-eamusement-import.md에 있습니다.

Production(https://iidx.hyns.dev): push 후 GET /api/extension/session 200 `user: null`, GET /api/import/status 401, GET /api/catalog 200을 확인했습니다. 새 라우트가 응답하므로 빌드 단계의 마이그레이션 0005와 배포가 끝난 상태입니다.

## 익스텐션 반영을 가져오기 화면 경유로 전환

현재 상태: 구현·검증·기록·GitHub 반영 완료 (5/5). 실제 Chrome에 로드한 익스텐션과 운영 화면의 왕복은 사용자 확인 대기

- [x] a. 계약 추가 — docs/E-AMUSEMENT.md의 "익스텐션 반영 흐름 (페이지 경유)"(메시지 규약, 응답의 변경 목록)
- [x] b. iidx-rank(Opus) — /import 화면(대기·로그인 안내·업로드 중·결과 표·실패), 응답 changes, X-Import-Channel 채널 힌트, ko·ja·en 메시지
- [x] c. 파서(Opus) — 직접 POST 제거, handoff와 iidx-rank용 content script, 진행 중 상태, popup 문구
- [x] d. main — 실패 보고 뒤에도 handoff를 만료까지 유지하도록 수정, robots에 /import 추가, 실제 content script 번들과 로컬 /import 화면의 왕복 검증
- [x] e. 기록·commit·push, 익스텐션 재빌드

사용자 지적(2026-10-07): 익스텐션에서 반영하면 ORIGIN_NOT_ALLOWED가 떴고, 서버에 ID를 등록하는 방식 자체를 없애 달라는 요청이었습니다. 출처 검사를 완화하는 변경은 권한 검사에서 거부되어 적용하지 않았고, 사용자 결정으로 익스텐션이 가져오기 화면을 열어 화면이 직접 업로드하는 방식으로 바꿨습니다. 화면은 "업로드 중입니다"를 보여 준 뒤 결과 표를 보여 줍니다. 서버의 출처 검사와 인증 코드는 바꾸지 않았습니다. 같은 작업의 후속이라 Workflow 도구(에이전트 2개, Opus)를 그대로 썼습니다.

검증(임시 SQLite): typecheck 오류 0, test 203 pass, lint 오류 0·기존 경고 4, build 성공(/ko·/ja·/en/import 부분 프리렌더). 파서는 typecheck 오류 0, test 148 pass, build 성공. 로컬 서버(포트 3111)의 /import 화면에 빌드된 rank-content-script.js를 넣고 background 응답만 흉내 내어 hello → ready → payload → POST /api/import/records(channel extension) → 결과 표 → result 보고까지 확인했습니다. 임시 DB의 catalog 캐시가 비어 있어 곡명 행은 "알 수 없는 곡"으로만 확인했고 곡명 매핑은 단위 테스트로 확인했습니다.

## 홈 대시보드

현재 상태: 구현·검증·기록·GitHub 반영 완료 (5/5)

- [x] a. 현재 홈 화면과 쓸 수 있는 데이터 확인, 구성 결정
- [x] b. 데이터(Opus) — 내 글과 내 글에 달린 최근 댓글 조회 API, 대시보드 집계 순수 함수(램프 현황·랭크별 달성·최근 갱신 기록)와 테스트
- [x] c. 화면(Opus) — 로그인 사용자 대시보드(프로필·플레이어 정보, 노트레이더, 램프 현황, 최근 플레이곡, 게시판 활동, 가져오기 요약)와 비로그인 화면, ko·ja·en 메시지, 뷰포트별 화면 확인
- [x] d. main의 diff 확인·화면 확인·최소 검증
- [x] e. 기록·commit·push

사용자 요청(2026-10-07): 사용자 데이터 정보(파싱한 것 포함), 최근 플레이곡, 내가 쓴 글 바로가기와 새 댓글 여부를 포함해 가진 정보를 콘텐츠 영역 안에서 스크롤 없이 한 번에 보이게 합니다. 진행 방식은 이 세션에서 정한 대로 Workflow 도구와 Opus·Sonnet입니다.

main의 기본값: 스크롤 없는 배치는 데스크톱(md 이상)의 콘텐츠 영역 기준이고, 모바일은 기존 문서 스크롤을 유지해 패널을 세로로 쌓습니다. 최근 플레이곡은 기록의 갱신 시각 순입니다. 새 댓글 표시는 DB 변경 없이, 내 글에 다른 사용자가 단 최근 댓글 중 이 브라우저에서 마지막으로 확인한 시각 이후의 것에 붙입니다(브라우저 저장). 비로그인 화면은 공지·최근 글·난이도표 현황과 로그인 안내를 보여 줍니다. DB 스키마는 바꾸지 않습니다. 기준: AGENTS.md, llm-rules 전문, docs/DESIGN.md, docs/ARCHITECTURE.md, docs/CACHE.md, docs/COMMUNITY.md, 설치본 Next 문서.

결과: Workflow 1회(에이전트 2개, Opus)로 데이터 계층과 화면을 순서대로 만들었습니다. 새 API는 GET /api/board/mine(내 글 최근 5건, 내 글에 다른 사용자가 단 댓글 최근 8건)이고 집계는 entities/dashboard의 순수 함수입니다. 배치는 콘텐츠 영역 폭의 컨테이너 쿼리로 1·2·3·4열을 고르며, 목록은 패널 높이에 들어가는 행만 보이고 넘치는 행은 통째로 숨깁니다. 최근 가져오기 요약은 내 정보 패널에 합쳤습니다. 새 댓글 표시는 브라우저 저장({ seenAt, seenCommentIds })이고 댓글의 글로 이동하거나 모두 확인을 누를 때만 확인 처리합니다.

검증(임시 SQLite, 공개 난이도표 667건 수집): typecheck 오류 0, lint 오류 0·기존 경고 4, test 236 pass, build 성공(홈 부분 프리렌더 유지). storage 조회 22개 단언 통과. 브라우저에서 1280x720·1440x900·1920x1080·1024x768(사이드바 펼침과 접힘), 1280x620에서 문서와 콘텐츠 영역의 scrollHeight와 clientHeight가 같고 패널 넘침이 없음을 확인했습니다. 높이 500 미만은 최소 높이 때문에 콘텐츠 영역이 스크롤하고, 모바일 390x844는 문서 스크롤로 쌓이며 가로 넘침이 없습니다. 다크 테마, 빈 계정, 비로그인 화면도 확인했습니다. main은 스크린샷 5장을 직접 보고 확인했습니다.

미검증·보류: 공지가 있는 비로그인 화면, 패널별 오류 상태의 실제 재현, 768~975px 폭의 1열 배치. 노트레이더 차트의 축 최대값 200은 가정입니다. board_post(author_id)에 인덱스가 없어 글이 많아지면 추가가 필요합니다. 랭크 미등록 보면은 랭크별 달성에서 제외했습니다.

후속 수정(2026-10-07): 사용자 지적으로 랭크별 패널을 게이지 기준(노멀 클리어 이상, 하드 하드 이상)으로 나누지 않고, 노멀 랭크·하드 랭크 각각에서 NO_PLAY가 아니면 모두 플레이한 것으로 세도록 바꿨습니다. 패널 이름은 랭크별 플레이, 열 이름은 노멀 랭크·하드 랭크입니다. 집계 함수는 getRankPlayCounts입니다. 검증: typecheck 오류 0, 대시보드 테스트 27 pass, 변경 파일 eslint 오류 0.

후속 수정 2(2026-10-07): 플레이 수만 보여 주는 패널이 모호하다는 지적에 따라, 사용자 선택으로 랭크별 램프 분포로 바꿨습니다. 랭크마다 램프 색 누적 막대와 플레이 수/전체를 보여 주고, 패널 머리의 전환 버튼으로 하드 랭크(기본)와 노멀 랭크를 고릅니다. 집계 함수는 getRankLampDistribution, 표시 컴포넌트는 features/dashboard-lamp/rank-lamp-list입니다. 검증: typecheck 오류 0, test 전체 통과, 변경 파일 eslint 오류 0, 세 메시지 파일 키 일치. dev 서버(임시 SQLite, 기록 260건)에서 1440x900과 1280x720 화면을 확인했고 문서·패널 넘침 0, 전환 버튼 동작을 확인했습니다.

## Google Search Console 소유권 확인 파일

현재 상태: 완료 (2026-10-08)

사용자 요청으로 public/google19f71cd33313e675.html을 저장소에 추가해 https://iidx.hyns.dev/google19f71cd33313e675.html 로 노출했습니다. src/proxy.ts의 matcher가 점이 든 경로를 제외하므로 로케일 리다이렉트 없이 정적 파일로 응답합니다. 확인 상태를 유지하려면 이 파일을 지우지 않습니다.

## 개인정보처리방침 페이지와 익스텐션 권한 축소

현재 상태: 구현·검증·기록·GitHub 반영 완료 (4/4). 권한 축소 뒤의 실제 Chrome 동작은 사용자 확인 대기

- [x] a. 문의 연락처 확인, 두 저장소 공개 여부 확인
- [x] b. iidx-rank(Opus) — /privacy 페이지(ko·ja·en), 실제 코드가 다루는 데이터만 기술, sitemap·사이드바 하단 링크
- [x] c. 파서(Opus) — tabs·unlimitedStorage 권한이 실제로 필요한지 코드 근거로 검토하고, 필요 없으면 제거와 테스트
- [x] d. main의 내용·diff 확인, 최소 검증, 기록·commit·push, 익스텐션 재빌드

사용자 요청(2026-10-08): Chrome 웹 스토어 제출용 개인정보처리방침 URL로 쓸 페이지를 만들고, 익스텐션의 tabs·unlimitedStorage 권한을 뺄 수 있는지 검토합니다. 문의 연락처는 사용자 선택으로 이메일 gumyoincirno@gmail.com과 GitHub 저장소 이슈(B-HS/iidx-rank, B-HS/iidx-rank-data-parser 모두 공개 확인)를 함께 적습니다. 방침은 법률 검토를 거친 문서가 아니므로 코드로 확인한 사실만 적고 과장하거나 지어내지 않습니다. 진행 방식은 이 세션에서 정한 대로 Workflow 도구와 Opus·Sonnet입니다.

결과: 창이 꺼져 workflow가 한 번 중단됐고(파일 변경 전), 사용자 요청으로 같은 workflow를 다시 실행했습니다(에이전트 2개, Opus).

/privacy: 정적 서버 컴포넌트이고 본문은 messages의 privacy 네임스페이스(ko·ja·en)입니다. 수집 정보와 시점, 이용 목적, 공개 범위, 익스텐션이 읽고 저장하고 보내는 것과 하지 않는 일, 쿠키와 브라우저 저장소 9종, 외부 제공자(Vercel, Turso, Cloudflare R2, GitHub·Naver), 판매·제3자 제공 없음, 보관과 삭제, 문의처(이메일과 GitHub 이슈 두 곳), 시행일 2026-10-08을 담았습니다. 코드로 확인한 사실만 넣었고 법적 근거, 국외 이전, 보관 기한, 규정 준수 주장은 넣지 않았습니다. 사이드바 하단 보조 링크와 로그인 대화상자 링크, sitemap을 추가했습니다. main이 한국어 본문 전체와 화면을 읽어 확인했고 한국어 줄바꿈(break-keep)만 고쳤습니다.

익스텐션 권한: tabs와 unlimitedStorage를 제거해 permissions가 storage 하나입니다. 근거는 Chrome 공식 문서(탭 생성·이동·닫기는 권한 불필요, Tab.url은 host permission으로 채워짐, storage.local 한도 10MB)와 dataset 크기 측정(현실적 최대 약 2~3MB)입니다. 권한 없는 호스트로 넘어가면 tab.url을 읽을 수 없으므로, 로딩이 끝났는데 기대한 주소임을 확인하지 못하면 즉시 url_mismatch로 처리하도록 waitForLoad를 바꿨습니다.

검증: iidx-rank typecheck 오류 0, lint 오류 0·기존 경고 4, test 236 pass, build 성공, 세 로케일 화면을 1280x720과 390x844에서 확인(가로 넘침 없음). 파서 typecheck 오류 0, test 165 pass, build 성공.

미검증·사용자 확인: 권한 축소 뒤 실제 Chrome에서의 수집 전체 흐름(host permission만으로 onUpdated의 tab.url이 채워지는지), 설치 시 방문 기록 경고가 사라졌는지. 방침은 법률 검토를 거치지 않았습니다. 계정 삭제 화면이 없어 문의로 요청하도록 적었습니다.

## 익스텐션 스토어 링크와 README 개편

현재 상태: 구현·검증·기록·GitHub 반영 완료 (4/4)

- [x] a. 스토어 주소 응답 확인, 두 저장소의 README·라이선스·자산 확인
- [x] b. iidx-rank(Opus) — 익스텐션 설치 링크를 가져오기 관련 화면에 배치, README를 TAIDE 형식으로 개편(스크린샷 포함)
- [x] c. 파서(Sonnet) — README를 TAIDE 형식으로 개편(스토어 설치 안내, 스크린샷), 문서의 설치 안내 갱신
- [x] d. main의 확인·최소 검증·commit·push

사용자 요청(2026-10-08): 익스텐션이 Chrome 웹 스토어에 게시됐습니다(https://chromewebstore.google.com/detail/iidx-data-parser/ihhbemlpcommigeghkpfahgncipbikmk). iidx-rank에서 UI/UX상 적절한 곳에 이 익스텐션으로 가는 길을 두고, 두 저장소의 README를 /Users/hyunseokbyun/development/TAIDE/README.md 형식으로 고칩니다. 진행 방식은 이 세션에서 정한 대로 Workflow 도구와 Opus·Sonnet입니다.

main의 기본값: README는 참고 문서와 같은 영어로 씁니다(공개 저장소이고 사이트가 ko·ja·en을 지원). 두 저장소 모두 LICENSE 파일이 없으므로 라이선스 절은 넣지 않습니다. 스크린샷은 개인정보가 없는 공개 화면(운영 난이도표, 익스텐션 popup 확인용 화면)만 씁니다. 파서 저장소의 추적되지 않은 data-parser.zip은 사용자 파일이라 건드리지 않습니다.

결과: Workflow 1회(에이전트 2개, Opus와 Sonnet). 스토어 주소는 shared/constants/site.ts의 EXTENSION_STORE_URL이고 링크 표현은 features/extension-store-link 하나입니다(새 탭, 외부 링크 아이콘, 접근 가능한 이름). 넣은 곳은 설정의 가져오기 섹션(익스텐션으로 가져오기 소제목 아래 보조 버튼), /import의 익스텐션 무응답 상태(주 버튼), 홈 내 정보 패널의 가져온 기록 없음 상태, 비로그인 홈 소개 문장의 인라인 링크입니다. /import는 무응답과 none 응답을 나눠, 익스텐션이 이미 있는 사용자에게는 설치를 권하지 않습니다. 사이드바·헤더·전역 배너와 개인정보처리방침에는 넣지 않았습니다. 두 README는 TAIDE 구성으로 영어로 다시 썼고 License 절은 없습니다. 스크린샷은 운영 난이도표의 비로그인 화면과, 가짜 표본 데이터로 띄운 익스텐션 popup입니다.

검증(임시 SQLite): typecheck 오류 0, lint 오류 0·기존 경고 4, test 236 pass, 메시지 키 일치, build 성공(설정 섹션 마크업 최종 수정 전 실행, 이후는 typecheck·lint·dev 렌더로 확인). 화면은 비로그인 홈·가입 후 홈(1280x720, 1440x900)·/settings·/import·모바일 390x844에서 넘침 0과 링크 href·새 탭 속성을 확인했습니다. main은 설정·가져오기 화면 스크린샷과 두 README, 스크린샷 이미지를 직접 확인했습니다.

미검증: 실제 익스텐션이 설치된 브라우저에서 /import의 hello·none 흐름, Chrome 외 Chromium 브라우저에서의 설치.

## 난이도표 표시 정리와 모바일 헤더 검색

현재 상태: 구현·검증·기록 완료 (5/5)

- [x] a. 클리어 램프 깜빡임 제거 — 두 색 램프(EX HARD·FULL COMBO)는 대시보드와 같은 위아래 분할 고정 배경으로 표시
- [x] b. 난이도 색(HYPER 노랑·ANOTHER 빨강·LEGGENDARIA 보라) 제거, 곡명을 보여 주는 모든 화면에서 LEGGENDARIA 곡명 앞에 `[L] ` 접두사 표시
- [x] c. 모바일(md 미만) 난이도표 헤더에 곡명 검색창을 바로 노출하고 입력 즉시 필터
- [x] d. 난이도표 카드 그리드를 모바일 5열로 변경
- [x] e. main의 diff 확인·최소 검증·모바일 화면 확인·commit·push

사용자 요청(2026-10-29): 위 1~4번. 5번(웹에서 직접 e-amusement 수집)은 조사 후 사용자 결정으로 제외했습니다. 조사 결론은 docs/acknowledge/2026-10-29-eamusement-web-collection.md에 있습니다. 진행 방식은 사용자 지시대로 Workflow 도구입니다.

결과: Workflow 1회(구현 Sonnet 2명 병렬, 검증 Sonnet 1명). 램프는 애니메이션 없이 위아래 분할 고정 배경으로 바꿨습니다(EX HARD 빨강/노랑, FULL COMBO 흰색/초록). 카드·최근 기록의 난이도 색 테두리와 관련 CSS 변수·상수를 지웠습니다. 곡명 표시는 shared/lib/chart-title.ts의 formatChartTitle로 LEGGENDARIA에 `[L] `을 붙이며, 적용 위치는 난이도표 카드·상세 다이얼로그·홈 최근 기록·프로필 기록 목록·가져오기 변경 표·미일치 목록입니다. 카드 aria-label은 난이도명을 이미 읽으므로 원래 곡명을 유지합니다. 검색과 정렬은 원래 곡명 기준입니다. 모바일 헤더(md 미만)는 제목 대신 곡명 검색창을 보여 주고(제목은 sr-only 유지), 입력할 때마다 바로 필터링합니다. 필터 시트의 검색과 같은 상태를 공유합니다. 그리드는 xl 미만 5열, xl 6열, 2xl 7열입니다.

검증: typecheck 오류 0, 변경 파일 ESLint·Prettier 통과, 제거한 심볼의 남은 참조 0. 로컬 SQLite(셸 환경변수로 DATABASE_URL=file:./data/iidx.db 지정)로 dev 서버를 띄워 360x780 모바일에서 헤더 높이 48px, 검색창 폭 119px·글꼴 16px, 'Beyond' 입력 즉시 카드 3개, 램프 animation-name none, 가로 넘침 없음을 확인했습니다. 1280x800 데스크톱에서는 헤더가 변경 전과 같고 6열에 `[L]` 표시를 확인했습니다.

남은 사항: 360px 5열에서는 카드 폭이 약 72px이라 곡명이 두 줄에서 3~4글자만 보이고 잘립니다. 로그인 상태에서는 새로고침 버튼이 더해져 검색창이 약 87px로 좁아집니다(추정, 미측정). 로컬 .env의 DATABASE_URL이 turso: 스킴이라 기본 설정으로는 dev 서버가 DB에 연결하지 못합니다(이번 변경과 무관).

## 난이도표 모바일 표시 후속 조정

현재 상태: 구현·검증·기록 완료 (3/3)

- [x] a. 모바일(md 미만) 카드 글꼴 축소 — 새 토큰 `--text-3xs`(0.5625rem, 9px)를 곡명·버전 줄에 적용하고 md 이상은 기존 `text-2xs`(11px) 유지
- [x] b. 미플레이(NO_PLAY) 램프를 회색 채우기 대신 테두리만 있는 빈 칸으로 표시 — 난이도표 카드 램프만 해당하며, 홈 대시보드 분포 막대·범례는 비율 표시를 위해 회색 유지
- [x] c. 모바일 헤더 검색창 높이를 노멀/하드 토글(h-7, 28px)과 맞추고 배경을 `bg-card`로 밝힘(라이트 흰색, 다크에서도 헤더 배경보다 밝음)

사용자 요청(2026-10-29)이며, 사용자 선택에 따라 Workflow 없이 main이 직접 수행했습니다. 검증: 변경 파일 Prettier·ESLint 통과. 로컬 SQLite dev 서버 360x780에서 검색창 높이 28px(토글 28px)·글꼴 16px, 검색창 배경 lab(100)·헤더 배경 lab(94.78), NO_PLAY 램프 배경 투명에 inset 1px 테두리, 카드 곡명 9px, 가로 넘침 없음을 확인했습니다.

추가 조정(2026-10-29, 사용자 지적: 곡명이 제대로 안 보임): 원인은 글꼴 크기보다 로고 표시 모드에서 곡명에 붙은 `pr-8`(32px) 여백이었습니다. 약 72px 카드에서 곡명이 쓸 수 있는 폭이 약 25px뿐이었습니다. `--text-3xs`를 0.5rem(8px)으로 줄이고, 여백은 md 이상에서만 적용합니다(`md:pr-8`). 360x780에서 곡명 폭 56px, 곡명 위치 6~26px, 등급 표시 영역 26~36px로 겹침과 가로 넘침이 없음을 확인했고 Prettier 통과입니다.

추가 조정(2026-10-29, 사용자 요청): 모바일 카드 글꼴을 6px(`--text-3xs: 0.375rem`, 줄 높이 7.5px)로 더 줄였습니다. 360x780에서 글꼴 6px 적용과 가로 넘침 없음을 확인했고 Prettier 통과입니다.

추가 조정(2026-10-29, 사용자 요청): 난이도표 램프의 오른쪽 구분선과 미플레이 외곽선을 제거했습니다. 미플레이 램프는 아무것도 보이지 않습니다. 구분선이 없으면 흰색 HARD 램프가 라이트 모드의 흰 카드에서 보이지 않으므로, 사용자 선택에 따라 라이트 모드의 `--iidx-hard`를 `#d4d4d4`로 바꾸고 다크 모드(`.dark`, `[data-theme=dark]`)는 `#ffffff`를 유지합니다. 이 토큰은 홈 대시보드의 램프 막대·범례에도 함께 적용됩니다. 360x780에서 box-shadow none, 미플레이 배경 투명, HARD 라이트 rgb(212,212,212)·다크 rgb(255,255,255), FULL COMBO 위 절반이 같은 색으로 바뀌는 것을 확인했고 Prettier 통과입니다.

## 기본 테마 다크

현재 상태: 구현·검증·기록 완료 (1/1)

- [x] a. next-themes 기본 테마를 light에서 dark로 변경 — `shared/constants/ui.ts`의 `DEFAULT_THEME`를 앱 provider와 global-not-found 두 곳에서 사용

사용자 요청(2026-10-29). 이미 테마를 고른 사용자는 localStorage(`iidx-rank-theme`)에 저장된 값이 우선이라 그대로 유지됩니다. 검증: typecheck 오류 0, 변경 파일 ESLint·Prettier 통과. 저장된 테마가 없는 새 브라우저 컨텍스트에서 html class dark, color-scheme dark, 어두운 배경을 확인했습니다.

## e-amusement 곡명 표기 차이 보정

현재 상태: 구현·검증·기록 완료 (6/6)

- [x] a. 곡명 키를 `entities/catalog/chart-title.ts`로 분리 — `normalizeTitleKey`·`canonicalChartId` 출력은 그대로 두고 호출부만 옮김
- [x] b. 보정 키 `normalizeTitleMatchKey`·`chartMatchKey`와 원문 별칭(`火影` → `焱影`) 추가
- [x] c. `planImport`가 catalog 차트 목록을 받아 exact `chartId` → 보정 키 순서로 해석하고, 보정 키가 겹치면 미일치로 남김
- [x] d. `eamusement.storage.ts`가 활성 catalog의 id·title·difficulty를 넘기도록 수정
- [x] e. 실제 여섯 곡(하트 누락 2, 공백 차이 2, 발음기호 누락 1, `火影`/`焱影` 1)과 모호성·정확 일치 우선·탁점 보존 테스트
- [x] f. 문서 갱신과 검증

문제: e-amusement가 보낸 `chartId`가 난이도표의 곡명 표기와 달라 해시가 어긋난 여섯 곡이 `unmatched`로 남았습니다. `chartId` 해시 입력은 기존 기록과 호환되어야 하므로 바꾸지 않고, 해석 단계에서만 곡명을 보정하기로 했습니다.

결과: `normalizeTitleKey`·`canonicalChartId`는 `entities/catalog/chart-title.ts`로 옮겼고 출력이 바뀌지 않는 것을 운영 catalog 673곡의 `chartId`를 다시 계산해 전부 일치하는 것으로 확인했습니다. `planImport`는 가져온 `chartId`가 활성 catalog에 있으면 그대로 쓰고, 없으면 `chartMatchKey`로 찾습니다. 같은 보정 키의 catalog 차트가 둘 이상이면 `null`로 두어 미일치로 남깁니다. 같은 차트로 해석되는 항목이 여럿이면 마지막이 이기고 변경 목록 순서는 처음 나온 차트 순서입니다. 보정 규칙과 별칭 추가 방법은 docs/E-AMUSEMENT.md, 원인 분류표는 docs/acknowledge/2026-11-03-eamusement-title-matching.md에 있습니다.

검증: `bun test src/entities/eamusement src/entities/catalog` 71 pass, `tsc --noEmit` 오류 0, 변경 파일 ESLint 오류 0, Prettier 차이 0. 운영 catalog 673곡(updatedAt 2026-10-29)을 내려받아 보정 키+난이도 충돌 0건과 여섯 곡의 e-amusement 표기가 각각 catalog chartId 하나로 해석되는 것을 확인했습니다.

## 모노레포 이전과 Sharpening 적용

현재 상태: 코드 이전과 디자인 교체 완료 (2026-12-23), Vercel 전환과 배포는 남음

- [x] a. 커밋 이력 없이 B-HS/gumyo.net의 apps/iidx-rank로 이전 (6ed66be). 선언 없이 쓰던 domhandler를 의존성에 추가하고 공통 버전은 루트 catalog로 옮김
- [x] b. 상대 경로 import를 alias로 통일 (3b6b843). 루트의 `bun run check:imports`가 검사
- [x] c. shadcn을 빼고 `@sharpening/core`·`@sharpening/css`로 교체 (a7e5dd8). 배치는 그대로 두고 자체 ui 컴포넌트 34개와 components.json을 삭제. src/shared/ui에는 sidebar·scroll-container·scroll-indicator·localized-dialog-content만 둠
- [x] d. 다른 제품의 명세였던 docs/DESIGN.md 삭제 (df863e4)
- [ ] e. Vercel 프로젝트의 저장소와 Root Directory(apps/iidx-rank) 전환. 그 전까지 운영은 이전 저장소에서 배포됩니다(docs/DEPLOYMENT.md)
- [ ] f. src/shared/constants/site.ts의 SITE_ISSUES_URL이 이전 저장소를 가리킵니다. 이전 저장소를 닫기 전에 바꿀 주소를 정합니다
- [ ] g. README의 docs/assets/screenshot.png는 디자인 교체 전 화면입니다. 배포 뒤 다시 찍습니다

실행: 저장소 루트에서 `bun install`을 한 번 하고 `bun run --cwd apps/iidx-rank <script>`로 실행합니다. 로컬 DB(data/)와 .env.local은 커밋하지 않으므로 다른 컴퓨터에서는 README의 Development 순서대로 db:migrate와 source:sync부터 실행합니다. 로컬에서 next start를 띄울 때의 주소 주의점은 루트 [docs/memory/workspace-pitfalls.md](../../../docs/memory/workspace-pitfalls.md)에 있습니다.

검증: 2026-12-23 `bun test` 242 pass. 타입 검사·lint·빌드와 화면 확인 결과, 원본부터 있던 hydration 오류는 루트 [docs/quality-assurance/2026-12-23-migration-checks.md](../../../docs/quality-assurance/2026-12-23-migration-checks.md)에 있습니다.

디자인을 바꾸면서 빠졌던 동작 세 가지를 같은 날 고치고 화면에서 확인했습니다.

- 전역 스크롤바 숨김 규칙을 다시 넣었습니다(src/app/globals.css).
- 터치 기기에서 난이도표 툴바 아이콘 버튼의 터치 영역이 한쪽으로 치우치던 문제를 고쳤습니다. 이웃 버튼과 겹치지 않도록 너비를 32px로 줄였습니다.
- 다이얼로그의 닫기 버튼 이름을 언어별로 읽습니다. Sharpening의 DialogContent는 "닫기"로 고정돼 있어 src/shared/ui/localized-dialog-content.tsx를 씁니다.
