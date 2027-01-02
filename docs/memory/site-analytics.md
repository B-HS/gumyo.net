# 방문 통계 (Google Analytics)

2027-01-02 에 blog 만 쓰던 것을 공개 사이트로 넓혔다. 사용자가 정한 범위는 로그인 없이 보는 공개 사이트다.

| 사이트 | 측정 ID | GA 의 속성과 스트림 |
| --- | --- | --- |
| blog | `G-ZPL25Q1YDG` | 속성 `bblog-hs`, 스트림 `blog`. 켜고 끄는 환경변수와 태그가 따로 있다([blog](./sites/blog.md)) |
| keyboard | `G-6EVM8ZV7M4` | 속성 `gumyo.net`, 스트림 `keyboard` |
| luck | `G-ZGQ68JZRN6` | 속성 `gumyo.net`, 스트림 `luck` |
| trend | `G-GBJEWLXQ9B` | 속성 `gumyo.net`, 스트림 `trend` |
| resume | `G-KGC00H13QZ` | 속성 `gumyo.net`, 스트림 `resume` |
| trip | `G-HKZE7PNRRF` | 속성 `gumyo.net`, 스트림 `trip` |

- 사이트마다 스트림을 따로 둔다. 기본 보고서는 경로만 보여 줘서 한 스트림에 모으면 여러 사이트의 `/` 가 한 줄로 합쳐진다.
- 화면은 `src/features/site-analytics/site-analytics.client.tsx` 하나를 각 사이트의 layout 에서 쓴다. 측정 ID 도 layout 에 적는다.
- 환경변수가 없다. 주소가 `SITES` 의 운영 주소와 같을 때만 켜진다. 로컬과 시험 서버에서는 아무것도 불러오지 않는다.
- 주소 뒤의 값(`?q=` 같은 것)은 보내지 않는다. trend 의 로그인과 북마크, trip 의 내 여행, 설정, 관리, 프로필, 로그인, 환영 화면은 세지 않는다.
- CSP 가 있는 사이트는 `src/shared/constants/analytics-origin.ts` 의 주소를 `site-proxy-config.ts` 에 더한다.
- 사이트를 더하거나 빼면 개인정보처리방침(`policy.constant.ts`)의 사이트 이름과 날짜를 함께 고친다. trip 은 방침이 따로 있고, 고치면 회원이 다시 동의한다([trip](./sites/trip.md)).

## 스트림을 만들 때

"향상된 측정" 의 세부 설정에서 네 가지를 끈다.

- 브라우저 방문 기록 이벤트를 토대로 한 페이지 변경사항: 켜 두면 세지 않기로 한 화면으로 옮겨 갈 때도 주소를 보낸다. 이동은 코드가 알린다.
- 사이트 검색, 양식 상호작용: 검색어와 입력 폼의 정보를 보낸다.
- 동영상에 호응: 쓰는 곳이 없다.

## 함정

- 2027년에 만든 스트림의 태그는 페이지의 `gtag('config')` 를 무시한다(`ignoreDupeGtagConfigCalls`). `send_page_view: false` 를 줘도 불러오자마자 주소를 통째로 보낸다. 그래서 `ga-disable-<측정 ID>` 를 켠 채 불러오고, 태그가 `event_callback` 으로 답한 뒤에 끈다. 정한 시간만 기다리면 느린 기기에서 샐 수 있다.
- 태그는 `arguments` 만 받는다. 배열을 넣으면 무시한다.
- 확인할 때는 전송을 끊지(abort) 말고 `204` 로 답한다. 끊으면 태그가 다시 보내 두 번 센 것처럼 보인다. 화면을 옮긴 뒤의 전송은 5초쯤 모았다가 나간다.
