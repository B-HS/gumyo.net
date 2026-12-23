# Keyboard Studio

Keyboard Layout Editor(KLE) JSON 을 고치면서 배열을 보고, 스위치 플레이트와 KiCad 프로젝트 파일로 내보내는 Next.js 앱이다. DB 는 쓰지 않는다.

## 개발

- 모노레포 `B-HS/gumyo.net` 의 `apps/keyboard-studio` 다. 전체 상태와 남은 일은 레포 루트의 [docs/HANDOFF.md](../../docs/HANDOFF.md) 에 있다.
- 설치는 레포 루트에서 `bun install` 한 번만 한다.
- 실행: `bun run --cwd apps/keyboard-studio dev`. 타입 검사와 테스트: `typecheck`, `test`(vitest)
- alias 를 추가하면 `tsconfig.json` 과 `vitest.config.ts` 두 곳에 적는다.

## 화면

- 왼쪽은 JSON 편집기, 오른쪽은 Keyboard · Plate · PCB · Build 탭이다. 1023px 이하에서는 위아래로 나뉜다.
- Keyboard: 배열 편집. 선택한 키의 속성이 오른쪽(좁은 화면에서는 아래)에 항상 보인다.
- Plate: STL · DXF · SVG · JSCAD 내보내기. PCB: `.kicad_pcb` · `.kicad_sch` · `.kicad_pro` 내보내기. Build: 부품 목록, 배선도, 전체 파일 zip
- 공유 링크는 배열을 압축해 주소의 `#share=` 뒤에 넣는다. 서버에 저장하지 않는다.
- 컴포넌트는 `@sharpening/core` 를 쓴다. `ui/` 에는 직접 만든 하위 메뉴와 `react-resizable-panels` 를 감싼 크기 조절 패널만 있다.

## KiCad

- PCB 탭의 렌더는 서버에서 `kicad-cli` 를 실행한다(`lib/server/kicad.ts`). 환경변수 `KICAD_CLI`, macOS 기본 설치 경로, `PATH` 순서로 찾고 없으면 503 을 반환한다. 파일 내보내기는 브라우저에서 만들어 `kicad-cli` 가 없어도 된다.
- `entities/pcb/footprint-data.ts` 와 `entities/sch/symbol-data.ts` 는 `scripts/build-footprints.mjs` 와 `scripts/build-symbols.mjs` 가 만든 파일이다. 직접 고치지 않는다. `build-symbols.mjs` 는 macOS 의 KiCad 설치 경로에서 심볼을 읽는다.

## 알아 둘 것

- WebGL 을 쓸 수 없는 브라우저에서 3D 보기를 누르면 화면 전체가 오류 페이지로 바뀐다. 이전 레포부터 있던 문제다.
- 이 앱의 `.gitignore` 가 `/docs` 를 제외한다. 문서를 `docs/` 에 두려면 그 줄부터 지운다.
