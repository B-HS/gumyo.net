# iidx-rank 의 e-amusement 가져오기

iidx-rank 와 크롬 확장 프로그램 IIDX Data Parser([B-HS/iidx-rank-data-parser](https://github.com/B-HS/iidx-rank-data-parser))가 함께 지키는 계약이다. 구현이 이 문서와 다르면 이 문서를 먼저 고치고 코드를 고친다.

## 흐름

1. 확장 프로그램이 `GET /api/extension/session` 으로 브라우저의 로그인 상태를 확인한다.
2. e-amusement 에서 기록을 모은 뒤 `/import` 를 새 탭으로 연다. 넘겨줄 데이터(handoff)는 10분 뒤 만료된다.
3. 화면과 content script 가 `window.postMessage` 로 대화하고, 화면이 받은 본문을 검증해 `POST /api/import/records` 로 올린다.
4. 화면이 결과를 보여 주고 확장 프로그램에 돌려준다. 비로그인이면 로그인한 뒤 같은 본문을 이어서 올린다.

확장 프로그램이 없으면 `/settings` 에서 rank-import v2 파일을 올린다. 확장 프로그램은 쿠키 값을 읽거나 저장하지 않는다. 업로드를 화면이 하므로 확장 프로그램의 id 를 서버에 등록하지 않아도 된다.

## rank-import v2

```jsonc
{
    "version": 2,
    "kind": "iidx-rank-import",
    "generatedAt": "2026-10-07T10:05:00.000Z",
    "gameVersion": 34,
    "style": 0,
    "player": { "djName": "-TEST-", "iidxId": "1234-5678", "danRank": "十段", "djPoint": 1234.56, "playCountSp": 432, "playCountDp": 123 },
    "notesRadar": { "NOTES": 128.45, "CHORD": 131.22, "PEAK": 118.9, "CHARGE": 142.0, "SCRATCH": 136.75, "SOF-LAN": 124.1 },
    "charts": [
        {
            "chartId": "chart-6d4d8c5dd256f3870c3527063b541f01",
            "title": "冥",
            "difficulty": "A",
            "level": 12,
            "lamp": "FULL_COMBO",
            "scoreGrade": "AAA",
            "exScore": 3123,
            "missCount": 2,
        },
    ],
}
```

| 필드 | 규칙 |
| --- | --- |
| `version`, `kind` | `2`, `iidx-rank-import`. 다르면 400 `INVALID_INPUT` |
| `generatedAt` | ISO 8601 UTC |
| `gameVersion` | 양의 정수 |
| `style` | `0` 은 SP, `1` 은 DP. `1` 은 400 `UNSUPPORTED_STYLE` |
| `player` | 객체나 `null`. 각 값도 `null` 이 될 수 있다. 문자열은 64자까지 |
| `notesRadar` | 여섯 축의 객체나 `null`. 각 축은 0 이상의 수나 `null` |
| `charts` | 20000건까지. 0건도 된다 |
| `charts[].chartId` | `^chart-[a-f0-9]{32}$` |
| `charts[].title` | 1자에서 200자 |
| `charts[].difficulty` | `B` `N` `H` `A` `L` |
| `charts[].level` | 1에서 12 |
| `charts[].lamp` | `NO_PLAY` `FAILED` `ASSIST` `EASY` `CLEAR` `HARD` `EX_HARD` `FULL_COMBO` |
| `charts[].scoreGrade` | `F` `E` `D` `C` `B` `A` `AA` `AAA` 나 `null` |
| `charts[].exScore`, `missCount` | 0 이상의 정수나 `null` |

모르는 필드는 거절한다. 필드를 더할 때는 `version` 을 올린다.

## API

응답은 `{ success: true, data }` 나 `{ success: false, error: { code, message } }` 이고 `Cache-Control: private, no-store` 다.

### `GET /api/extension/session`

`{ user: { id, name, handle } | null }` 을 준다. 비로그인도 200 이다. 이메일과 세션 토큰을 넣지 않고 CORS 머리글을 붙이지 않는다. 그래서 권한이 있는 확장 프로그램만 읽을 수 있다.

### `POST /api/import/records`

- 출처는 사이트의 주소이거나 `IIDX_EXTENSION_ORIGINS` 에 있어야 한다. 아니면 403 `ORIGIN_NOT_ALLOWED` 다. 이 환경변수는 확장 프로그램이 직접 부를 때만 필요하다.
- 비로그인은 401 `AUTH_REQUIRED`, 앞의 가져오기에서 10초 안이면 429 `IMPORT_COOLDOWN`, 2MB 를 넘으면 413 `PAYLOAD_TOO_LARGE` 다.
- `X-Viewer-Id` 가 세션의 사용자와 다르면 409 `VIEWER_CHANGED` 다. 머리글이 없으면 검사하지 않는다.
- 본문의 사용자 정보로 계정을 고르지 않는다. 늘 세션의 사용자에게 저장한다.

```jsonc
{
    "importId": 12,
    "channel": "extension",
    "importedAt": "2026-10-07T10:05:03.000Z",
    "receivedCount": 612,
    "matchedCount": 598,
    "changedCount": 41,
    "changes": [{ "chartId": "chart-...", "previousLamp": "CLEAR", "lamp": "HARD", "scoreGrade": "AA", "exScore": 3000 }],
    "unmatched": [{ "title": "곡명", "difficulty": "A" }],
}
```

- `channel` 은 사이트의 주소에서 왔으면 `file`, 확장 프로그램의 출처면 `extension` 이다. 사이트의 요청에 `X-Import-Channel: extension` 이 있으면 `extension` 으로 적는다. 표시할 때만 쓰고 권한 판단에 쓰지 않는다.
- `changes` 는 1000건, `unmatched` 는 200건까지다. `changedCount` 는 자르기 전의 수다. 기록이 없던 곡의 `previousLamp` 는 `null` 이다.

### `GET /api/import/status`

`{ latest }` 를 준다. 시각과 건수는 마지막 가져오기의 값이다. 플레이어 정보와 노트레이더는 DJ NAME 이 있는 마지막 가져오기의 값이다. 정보를 읽지 못한 가져오기가 앞의 정보를 가리지 않게 한다.

## 메시지

모두 `window.postMessage(message, window.location.origin)` 으로 보낸다. 받는 쪽은 `event.source` 와 `event.origin` 이 자기 창과 주소인지 확인하고 스키마로 검증한다. `channel` 은 늘 `iidx-rank-import` 다.

| type | 방향 | 나머지 | 뜻 |
| --- | --- | --- | --- |
| `hello` | 확장에서 화면 | 없음 | content script 가 준비됐다. 화면은 `ready` 로 답한다 |
| `ready` | 화면에서 확장 | 없음 | 화면이 받을 준비가 됐다 |
| `payload` | 확장에서 화면 | `handoffId`, `payload` | 넘겨줄 본문 |
| `none` | 확장에서 화면 | 없음 | 넘겨줄 것이 없다 |
| `result` | 화면에서 확장 | `handoffId`, `outcome` | 업로드 결과 |

- `outcome` 은 `{ status: "success", result }` 나 `{ status: "failed", code }` 다. `code` 는 서버의 코드이거나 화면이 정한 `INVALID_PAYLOAD`, `REQUEST_FAILED` 다. `VIEWER_CHANGED` 는 이미 약속한 `AUTH_REQUIRED` 로 바꿔 보낸다.
- 같은 `handoffId` 는 한 번만 스스로 올린다. 다시 시도는 버튼으로만 한다.
- 확장 프로그램은 성공을 받을 때까지 데이터를 갖고 있는다. 화면을 새로 고쳐도 다시 넘길 수 있다.
- 3초 안에 아무 응답이 없으면 확장 프로그램이 없다고 보고 설치 링크를 보인다. `none` 이면 설치 링크 없이 확장 프로그램에서 시작하라고 안내한다.

## 반영 규칙

- SP 의 레벨 12 이고 지금 곡 목록에 있는 것만 저장한다. `chartId` 는 곡명과 패턴으로만 만들어서 DP 나 다른 레벨을 섞으면 겹친다.
- `NO_PLAY` 는 값이 없다는 뜻이라 건너뛴다. 있던 기록을 지우지 않는다.
- 기준 시각은 `generatedAt` 과 서버가 받은 시각 가운데 이른 쪽이다. 지금 기록이 그보다 새로우면 건너뛴다. 오래된 파일이 새 기록을 덮지 않는다.
- `scoreGrade`, `exScore`, `missCount` 가 `null` 이면 지금 값을 유지한다. 메모는 늘 보존한다.
- 같은 곡이 여러 번 있으면 마지막 것을 쓴다.
- 바뀐 기록의 `updated_at` 은 기준 시각이고, 이력의 `recorded_at` 은 서버가 받은 시각이다. 변경 목록은 곡이 처음 나온 순서다.
- 확장 프로그램은 MISS COUNT 를 모으지 않아 늘 `null` 로 보낸다.
- 한 번의 가져오기는 트랜잭션 하나다. 바뀐 기록만 이력에 한 줄을 더하고, 하나라도 바뀌면 사용자별 번호를 올린다.
- 손으로 저장할 때는 램프나 DJ 랭크가 바뀐 경우에만 이력을 더하고 출처를 `manual` 로 바꾼다. 메모만 고치면 출처가 그대로다.
- 가져오기 한 번은 `eamusement_import` 의 한 행이고, 그때의 플레이어 정보, 노트레이더, 건수를 함께 갖는다. 이력의 `import_id` 가 이 행을 가리킨다.
- IIDX ID 는 본인의 화면에만 보인다. 공개 프로필에는 DJ NAME, 단위, 노트레이더, 동기화 시각만 나온다.

## 곡명 보정

규칙은 `src/entities/iidx-rank/catalog/chart-title.ts` 에 있다.

1. 가져온 `chartId` 가 곡 목록에 있으면 그 곡이다. 곡명이 달라도 같다.
2. 없으면 보정한 곡명과 패턴으로 찾는다. 라틴 문자의 발음기호, 장식 기호, 공백을 지우고 물결표를 하나로 맞춘 뒤 대문자로 비교한다. 가나의 탁점은 남긴다.
3. 그래도 없거나 둘 이상이면 일치하지 않은 곡으로 남긴다. 잘못 붙이는 것보다 낫다.

`chartId` 를 만드는 `normalizeTitleKey` 는 고치지 않는다. 출력이 바뀌면 저장된 기록과 이어지지 않는다.

결과의 일치하지 않은 곡에 같은 곡이 두 표기로 되풀이되는지 먼저 본다. 글자 자체가 다른 곡은 `TITLE_MATCH_ALIASES` 에 `[e-amusement 표기, 곡 목록 표기]` 로 넣는다. 고친 뒤 `bun test tests/entities/iidx-rank/eamusement tests/entities/iidx-rank/catalog` 를 돌린다.

보정 규칙을 정한 근거가 된 곡이다.

| 차이 | e-amusement | 곡 목록 |
| --- | --- | --- |
| 하트 기호 | 表裏一体!?怪盗いいんちょの悩み | 表裏一体!?怪盗いいんちょの悩み♥ |
| 하트 기호, 물결표 | キャトられ恋はモ~モク | キャトられ♥恋はモ～モク |
| 발음기호, 물결표 | 旋律のドグマ~Miserables~ | 旋律のドグマ～Misérables～ |
| 공백 | Timepiece phase II (CN Ver.) | Timepiece phase II(CN Ver.) |
| 공백 | We're so Happy (P\*Light Remix) IIDX ver. | We're so Happy(P\*Light Remix) IIDX ver. |
| 글자 | 火影 | 焱影 |

## 사이트가 직접 모으지 않는 이유

2026-10-29 에 사용자가 확장 프로그램만 쓰기로 정했다. e-amusement 는 다른 사이트가 응답을 읽거나 화면을 끼워 넣는 것을 허용하지 않고, 세션 쿠키도 다른 사이트의 요청에 붙지 않는다. 서버가 대신 로그인하려면 비밀번호를 맡아야 한다. 북마클릿은 될 수 있지만 북마크 등록이 필요하고 iPhone 에서 확인하지 못해 뺐다.

검토하고 고르지 않은 방법:

| 방법 | 고르지 않은 이유 |
| --- | --- |
| 북마클릿이 같은 탭에서 `/import` 로 넘기기 | 위와 같다. 다시 검토한다면 이것부터 본다 |
| 북마클릿이 새 탭과 메시지로 넘기기 | iPhone 에서 팝업이 막히고 뒤에 있는 탭이 멈출 수 있다 |
| 북마클릿이 개인 토큰으로 API 를 부르기 | 토큰이 북마크에 남고 인증하는 길이 늘어난다 |
| iPhone 단축어로 스크립트 실행 | 북마클릿이 안 될 때의 대안이다 |
| Safari 확장 프로그램 | 개발자 등록과 앱 심사가 필요하다 |
| 공식 CSV 를 받아 올리기 | 유료 코스가 필요해 보인다. 확인하지 않았다 |
| 서버가 대신 로그인하기 | 비밀번호를 맡아야 하고 봇 차단에 걸리기 쉽다 |

## 결정

사용자가 정한 것 (2026-10-07):

- 확장 프로그램은 브라우저의 로그인 상태를 그대로 쓴다.
- 과거 기록도 남긴다. 바뀔 때마다 이력을 더하고 화면은 최신 값을 읽는다.
- 저장하는 것은 곡의 기록(EX SCORE, MISS COUNT, 출처)과 플레이어 정보다.
- 확장 프로그램이 직접 올리지 않고 `/import` 화면이 올린다. 처음에는 직접 올렸는데 출처 검사에 막혔다. 확장 프로그램의 id 를 등록하는 절차를 없애 달라는 요청에 따라, 출처 검사를 느슨하게 하는 대신 화면을 거치게 했다.

구현하면서 정한 것: `NO_PLAY` 를 건너뛰기, SP 레벨 12만 반영하기, IIDX ID 를 공개하지 않기, 곡명이 둘 이상과 맞으면 붙이지 않기.

## 아직 없는 것

- 카카오 로그인
- DP 가져오기
- 설정에서 외부 계정을 연결하거나 끊기
- MISS COUNT 모으기. 곡마다 상세 화면을 읽어야 한다
- 곡마다 이력을 보는 화면
