# gumyo.net

개인 웹사이트 16개를 담은 Next.js 앱이다. 앱은 하나이고 도메인은 사이트마다 따로 둔다.

| 사이트                  | 주소                                               | 하는 일                                  |
| ----------------------- | -------------------------------------------------- | ---------------------------------------- |
| Badge                   | [badge.hyns.dev](https://badge.hyns.dev)           | README 배지 만들기                       |
| Blog                    | [blog.gumyo.net](https://blog.gumyo.net)           | 글과 로그                                |
| BCalendar               | [calendar.gumyo.net](https://calendar.gumyo.net)   | 일정 관리                                |
| gumyo.net               | [gumyo.net/manage](https://gumyo.net/manage)       | 여러 사이트의 자료 관리와 정책           |
| IIDX Rank               | [iidx.hyns.dev](https://iidx.hyns.dev)             | beatmania IIDX SP ☆12 난이도표와 기록    |
| Keyboard Studio         | [keyboard.gumyo.net](https://keyboard.gumyo.net)   | 키보드 배열과 기판 설계                  |
| 로또 6/45               | [luck.gumyo.net](https://luck.gumyo.net)           | 회차별 당첨번호                          |
| Mail                    | [mail.gumyo.net](https://mail.gumyo.net)           | 여러 메일 계정을 한 화면에서 쓰는 웹메일 |
| Portfolio               | [pf.hyns.dev](https://pf.hyns.dev)                 | 작업 모음                                |
| R-BMS                   | [bms.hyuns.uk](https://bms.hyuns.uk)               | BMS 플레이어 R-BMS 의 점수 서버          |
| Resume                  | [resume.gumyo.net](https://resume.gumyo.net)       | 웹 이력서                                |
| 履歴書ジェネレーター    | [rirekisyo.gumyo.net](https://rirekisyo.gumyo.net) | 일본식 이력서 만들기와 인쇄              |
| Photo Scanner & Cropper | [photo.hyns.dev](https://photo.hyns.dev)           | 사진 속 문서를 반듯한 스캔으로 저장      |
| Storage                 | [storage.gumyo.net](https://storage.gumyo.net)     | 파일 보관함                              |
| Trender                 | [trend.gumyo.net](https://trend.gumyo.net)         | 기술 기사 모음                           |
| Trip                    | [trip.gumyo.net](https://trip.gumyo.net)           | 여행 일정                                |

## 사이트

### Badge

README 에 넣는 배지를 묶음으로 만들고 HTML, Markdown, 주소로 복사한다. PNG 와 SVG 로 받을 수 있다. 글꼴, 색, 아이콘, 크기는 주소의 파라미터로 정한다.

### Blog

글, 로그, 댓글을 보여 준다. 글마다 마크다운 원문(`/article/<번호>.md`)이 있고 [RSS](https://blog.gumyo.net/feed.xml)로 구독할 수 있다. 관리자는 같은 사이트에서 글을 쓰고 예약한다.

### BCalendar

월간 격자에서 일정을 만들고 끌어서 옮긴다. 반복 일정, 그룹, 검색, AI 도우미가 있고 CalDAV 로 다른 달력 앱과 연결한다.

### gumyo.net

`/manage` 에서는 로그인한 사람이 자기 일정, 파일, 메일 계정, 이력서, 키를 다룬다. `/admin` 은 관리자 화면이고 `/policy` 에는 개인정보처리방침과 이용약관이 있다. 첫 화면은 아직 없다.

### IIDX Rank

- 노멀과 하드 게이지의 난이도표를 랭크마다 묶어 보여 준다. 표는 로그인하지 않아도 볼 수 있다
- 로그인하면 곡마다 클리어 램프, DJ LEVEL, 메모를 남긴다
- [크롬 확장 프로그램](https://chromewebstore.google.com/detail/iidx-data-parser/ihhbemlpcommigeghkpfahgncipbikmk)이나 파일로 e-amusement 의 기록을 가져온다
- 공개 프로필, 팔로우, 게시판이 있다. 한국어, 일본어, 영어로 볼 수 있다

IIDX Rank 는 비공식 팬 프로젝트이고 KONAMI 와 관계없다.

### Keyboard Studio

Keyboard Layout Editor(KLE) JSON 을 고치면서 키보드 배열을 보고, 만들 때 쓰는 파일로 내보낸다.

- 스위치 플레이트: STL, DXF, SVG, JSCAD
- KiCad 프로젝트: `.kicad_pcb`, `.kicad_sch`, `.kicad_pro`
- 부품 목록, 배선도, 모든 파일을 묶은 ZIP
- 배열은 서버에 저장하지 않는다. 공유 링크는 배열을 압축해 주소의 `#share=` 뒤에 넣는다

### 로또 6/45

회차를 옮겨 가며 당첨번호를 본다. 번호판과 최근 20회 표, 내 번호의 등수, 회차마다의 공유 그림이 있다. 내 번호는 브라우저에만 저장한다.

### Mail

Gmail, Naver, Daum, IMAP 계정의 메일을 읽고 쓴다. 대화 묶음, 서명, 자동 임시보관, 검색, AI 도우미가 있고 앱으로 설치할 수 있다. 한국어와 영어로 볼 수 있다.

### Portfolio

제품과 개인 프로젝트를 소개한다. 프로젝트마다 화면 그림과 A4 한 장의 설명이 있고, 전체를 PDF 로 인쇄할 수 있다. 한국어와 일본어로 볼 수 있다.

### R-BMS

리듬 게임 R-BMS 가 보내는 점수의 순위, 플레이어의 기록, 난이도표를 본다. 화면을 옮기는 중이다. 한국어, 일본어, 영어로 볼 수 있다.

### Resume

한국어, 영어, 일본어로 보는 웹 이력서다. 인쇄하면 제출용 문서가 되고, 관리자로 로그인하면 화면에서 바로 고친다.

### 履歴書ジェネレーター

일본식 이력서(履歴書)와 경력서(職務経歴書)를 칸마다 채워 저장하고 A4 로 인쇄한다. 저장한 문서의 내용을 AI 도우미에게 물을 수 있다. 로그인해야 쓰고 화면은 일본어다.

### Photo Scanner & Cropper

- 사진에서 문서의 네 꼭짓점을 잡으면 기울기를 펴서 PNG 나 JPG 로 저장한다
- 사진을 서버로 보내지 않는다. 여는 것부터 저장까지 모두 브라우저에서 한다. 설치하면 오프라인에서도 쓸 수 있다
- JPEG, PNG, WebP, AVIF, HEIC, TIFF, GIF, BMP, ICO, SVG, TGA, PNM, QOI, HDR 을 연다. JPEG XL 과 JPEG 2000 은 브라우저가 지원할 때만 열린다
- 40MB 가 넘는 파일은 열지 않는다. 긴 변이 3000px 을 넘는 사진은 줄여서 연다
- 웹앱은 사진 앱에 직접 저장할 수 없다. 휴대폰에서는 공유 시트에서 사진 저장을 고른다
- 한국어, 일본어, 영어로 볼 수 있다

### Storage

파일을 폴더로 나눠 올리고, 보고, 내려받는다. 끌어서 옮기기, 이미지 크게 보기, 공개 링크가 있다. 한국어, 일본어, 영어로 볼 수 있다.

### Trender

한국어, 일본어, 영어 기술 기사와 기업 소식을 모아 원문으로 보여 준다. 한 시간마다 새 기사를 받는다. 로그인하면 북마크와 읽음이 남는다.

### Trip

여행 일정을 만들고 함께 고친다. 공유 주소, A4 인쇄, 게시판, 자기 키로 쓰는 AI 도우미, [외부용 API](https://trip.gumyo.net/developers)가 있다. 한국어, 일본어, 영어로 볼 수 있다.

## 개발

[Bun](https://bun.sh) 1.4.5 이상이 필요하다.

```sh
bun install
bun run dev
```

사이트는 `http://<사이트>.localhost:3000` 으로 연다. `<사이트>` 는 [사이트 표](./src/shared/constants/site.ts)의 이름이다. 예: `http://keyboard-studio.localhost:3000`. DB 나 API 서버가 필요한 사이트는 환경변수를 먼저 넣는다.

- [구조와 명령](./docs/ARCHITECTURE.md)
- [환경변수](./docs/memory/environment.md)
- [코드 규칙](./AGENTS.md)
- [사이트마다의 규칙과 결정](./docs/memory/sites)
