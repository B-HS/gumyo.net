# keyboard-studio

기준일: 2026-12-25. Keyboard Layout Editor(KLE) JSON 을 고치면서 배열을 보고, 스위치 플레이트와 KiCad 프로젝트로 내보내는 사이트다. 주소는 `/` 하나이고 언어는 영어다. 로그인, DB, hub 호출이 없다.

## 화면

- 방문 통계는 [방문 통계](../site-analytics.md)를 따른다.
- 왼쪽은 JSON 편집기, 오른쪽은 Keyboard, Plate, PCB, Build 탭이다. 1023px 이하에서는 위아래로 나뉜다. 방향이 바뀌어도 네 탭의 설정이 남는다.
- 화면 전체를 브라우저에서만 불러온다. three, CodeMirror, JSCAD, 풋프린트는 다른 사이트의 묶음에 들어가지 않는다.
- 내보내는 파일은 Plate 가 STL, DXF, SVG, JSCAD, PCB 가 `.kicad_pcb`, `.kicad_sch`, `.kicad_pro`, Build 가 부품 목록, 배선도, 전체를 묶은 zip 이다.
- WebGL 을 쓸 수 없으면 3D 자리에 안내를 보인다. 파일 내보내기는 된다.
- 탭 네 개가 모두 떠 있어 배열이 바뀌면 함께 계산한다. 3D 용 판은 3D 를 볼 때만 만든다.
- 이 사이트에서는 단축키 `d` 로 테마를 바꾸지 않는다. 배열 편집 화면은 입력 요소가 아니라서 누를 때마다 바뀐다.

## 공유 링크

- 배열을 lz-string 으로 압축해 주소의 `#share=` 뒤에 넣는다. 서버에 저장하지 않는다. 이미 나간 링크가 있으므로 접두사와 형식을 바꾸지 않는다.
- 링크를 열면 주소에서 값을 지운다. 열어 둔 화면에서 주소만 바뀌어도 읽고, 이때는 되돌리기에 남긴다.

## 편집 상태

- 문서의 원본은 JSON 글이다. 계산은 `src/entities/keyboard-studio/kle/studio-document.ts` 에 있고 화면을 모른다.
- 편집하기 전에 아직 읽지 않은 글을 먼저 읽는다. 읽지 않으면 방금 친 글이 사라진다.
- 편집은 지금 배열을 받아 새 배열을 돌려주는 함수로 넘긴다. 편집할 때마다 키를 다시 정렬하므로 순서 번호를 기억해 두고 나중에 쓰면 다른 키가 바뀐다.
- 앞뒤 글이 같으면 되돌리기에 남기지 않는다.
- 키는 1,000개까지다. 넘는 편집은 일부만 넣지 않고 모두 거절한다. 행렬 좌표로 읽는 글자는 255까지다. 키의 위치, 크기, 회전 원점은 더한 뒤의 값으로 10,000u 까지다. 제한이 없으면 짧은 공유 링크 하나로 화면이 멈춘다.

## 플레이트와 기판

- 판의 좌표는 아래로 갈수록 y 가 커진다. STL 은 이 좌표를 그대로 쓰고, 3D 미리보기만 판을 돌려 아래 줄을 앞에 놓는다.
- 스태빌라이저의 크기는 `kle/stabilizer.ts` 한 곳에서 정한다. 키보다 크지 않은 가장 큰 크기를 쓰고, 엔코더에는 없다. 플레이트, 기판, 부품 표가 함께 쓴다.
- 세로 키의 방향은 KiCad 의 공식 세로 풋프린트를 따른다. KiCad 의 각도는 반시계가 양수이고 화면은 시계가 양수라 미리보기에서는 부호를 뒤집는다.
- 납땜 스위치의 풋프린트에는 스태빌라이저 구멍이 없다. 따로 놓는 스태빌라이저가 만든다.
- 기판은 KiCad 8, 회로도는 KiCad 9 형식이다. 원본에 있는 더 새로운 표시는 생성할 때 뺀다.
- 회로도에서는 엔코더도 누름 스위치 하나로 그린다. A, B, GND 핀이 없다. 기판 외곽선도 넣지 않는다.

## 생성 파일

- `pcb/footprint-data.ts` 와 `sch/symbol-data.ts` 는 `scripts/keyboard-studio/` 의 두 스크립트가 `vendor/keyboard-studio` 를 읽어 만든다. 손으로 고치면 다음 생성에서 사라진다. 스크립트를 고친다.
- 명령, 원본의 출처와 라이선스는 [vendor 의 README](../../../vendor/keyboard-studio/README.md)에 있다. `mx_switch.step` 의 출처는 모른다.

## KiCad 렌더

- 운영 서버에는 KiCad 를 설치하지 않는다. 렌더 주소는 503 과 `KICAD_UNAVAILABLE` 이고, 화면은 프로젝트를 받아 KiCad 가 있는 컴퓨터에서 열라고 안내한다. 파일 내보내기는 브라우저에서 하므로 상관없다.
- `kicad-cli` 는 `KEYBOARD_KICAD_CLI`(옛 이름 `KICAD_CLI`), macOS 의 기본 설치 경로, `PATH` 순서로 찾는다. 환경변수 이름은 방문자에게 보이지 않고 서버 로그에만 적는다.
- 한 번에 하나만 렌더한다. 겹친 요청은 기다리게 하지 않고 429 로 거절한다.
- 실행 이미지에는 `vendor/keyboard-studio/3dmodels` 만 들어간다. `next.config.ts` 에 적혀 있다.

## Sharpening 의 예외

| 자리 | 이유 |
| --- | --- |
| 하위 메뉴(`dropdown-submenu.tsx`) | 1.2.0 에도 하위 메뉴가 없다. 공통 `src/shared/ui/dropdown-menu-sub.tsx` 로 만든다 |
| 칸 크기 조절(`resizable.tsx`) | `ResizableSplit` 은 위아래로 나누지 못한다. 크기는 `'32%'` 처럼 단위를 붙인다. 숫자만 넘기면 px 로 읽는다 |
| 배선도의 선 색 | 화면은 토큰을 섞어 쓰고, 내려받는 SVG 는 고정 색을 쓴다 |
| 기판 미리보기의 색 | 실물의 색이다 |
| 키 글자 표의 20px 색 버튼과 크기 선택 | 288px 패널에 세 칸을 넣는다 |

## 시험 부채

| 확인하지 못한 것 | 이유와 위험 | 확인할 때 |
| --- | --- | --- |
| 내보낸 기판과 회로도를 KiCad 8, 9, 10 에서 열기 | KiCad 가 없는 컴퓨터에서 만들었다. 글의 구조만 시험했다. `kicad-cli` 시험 2개도 건너뛴다 | KiCad 가 있는 컴퓨터에서 `bun test tests/entities/keyboard-studio/pcb` 를 돌리고 파일을 직접 연다 |
| 실제 KiCad 의 렌더 결과와 3D 스위치 모델 | 가짜 `kicad-cli` 로만 시험했다 | 위와 같다 |
| Linux 의 KiCad 기본 3D 모델 | `src/shared/keyboard-studio/server/kicad.ts` 가 `share/kicad/3dmodels` 도 찾지만 Linux 에서 돌려 보지 않았다. 찾지 못하면 오류 없이 부품 모델만 빠질 수 있다 | Linux 서버에 KiCad 를 설치할 때 |
| `copy-kicad-sources.ts` | KiCad 가 설치된 Mac 에서만 돈다 | 원본을 새로 받을 때. 받은 뒤 두 생성 파일의 차이를 본다 |
