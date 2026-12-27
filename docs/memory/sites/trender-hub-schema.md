# trender 의 hub 데이터

trender 의 테이블은 hub 가 갖는다. 이 문서는 테이블의 뜻과 바꾸면 안 되는 것을 적는다. DDL, API, webhook, 이전하는 SQL 과 순서는 [스키마와 API 스펙](../single-app/trender-hub-spec.md)에 있다. 사이트의 동작은 [trender 문서](./trender.md)에 있다.

운영 데이터는 아직 옮기지 않았다. 합성 데이터로만 처음부터 끝까지 시험했다.

## 테이블

| 테이블 | 내용 | 옛 테이블 |
| --- | --- | --- |
| `trender_sources` | 수집하는 소스와 기업, 마지막 수신 시각 | `sources` |
| `trender_articles` | 기사의 원문 | `articles` |
| `trender_article_keywords` | 전에 뽑은 키워드 | `keywords_extracted` |
| `trender_reports` | 전에 만든 일일, 주간 리포트 | `reports` |
| `trender_report_items` | 리포트가 인용한 기사 | `report_items` |
| `trender_article_bookmarks`, `trender_report_bookmarks` | hub 사용자의 북마크 | `favorites` |
| `trender_article_views` | hub 사용자의 읽음 | `article_views` |
| `trender_legacy_users`, `trender_legacy_marks` | 주인을 아직 모르는 옛 북마크와 읽음 | `users`, `favorites`, `article_views` |

옮기지 않는 것:

- 세션. 로그인은 hub 가 맡는다.
- 수집이 겹치지 않게 하던 잠금. hub 의 정기 작업이 한 번에 하나만 돈다.
- 소스의 통계와 승격 단계. 읽는 코드가 없었다.
- 기사의 한국어 번역 본문. 읽는 화면이 없다. 번역한 제목은 검색에 쓰므로 옮긴다.

## 바꾸면 안 되는 것

- **기사, 리포트, 소스의 id**: `/article/<id>` 와 `/report/<id>` 주소, 리포트 본문의 `[#번호]` 인용, 북마크가 쓴다.
- **`provider_key`**: 수집기가 보내는 `providerId` 다. 값이 비어 있는 소스는 기사를 받지 않는다. 20개의 짝은 [소스 문서](./trender-sources.md)에 있다.
- **`url` 의 비교 방법**: 대소문자를 구분하고 다듬지 않는다. 다른 주소를 같은 글로 보거나 같은 글이 다시 들어오는 것을 막는다.
- **`citation_number`**: 본문의 인용 번호와 짝이다. 다시 매기지 않는다.

## 값의 뜻

- 시각은 모두 UTC 다. 옛 DB 의 수집 시각은 한국 시각으로 읽혀서 화면이 9시간을 뺐다. 옮긴 뒤에는 빼지 않는다.
- `published_at` 은 비어 있을 수 있다. 목록은 `sort_at` 으로 정렬하고, 발행 시각이 없으면 수집 시각이 들어간다. 발행 시각을 고치면 `sort_at` 도 함께 고친다.
- 기업은 소스의 `vendor` 가 정한다. 비어 있으면 일반 기사다. 리포트도 `vendor` 가 비어 있으면 일반 리포트다. 두 갈래는 화면에서 섞이지 않는다.
- 본문은 HTML 과 마크다운이 섞여 있고 형식을 적은 칸이 없다. 화면이 본문을 보고 가린다.
- 리포트의 `created_at` 은 실제로 만든 시각이 아닐 수 있다. 나중에 채운 리포트는 기간의 끝에 맞췄다. 정렬에만 쓴다.
- 인용이 없는 리포트가 있을 수 있다. 전에 저장하다 실패한 적이 있다. 화면은 인용이 없어도 열려야 한다.

## 정한 것

- 새 소스는 등록 화면 없이 행을 직접 더한다. 피드 주소가 바뀌면 새 소스를 만들지 않고 `value` 를 고친다.
- 리포트에는 기간과 언어의 유일 키를 두지 않는다. 옛 유일 키는 `vendor` 가 빈 값인 일반 리포트의 중복을 막지 못했다. 리포트 생성을 다시 켤 때는 빈 값이어도 중복을 막는 키를 먼저 정한다.
- 옛 북마크와 읽음은 주인과 연결하지 않은 채로 옮긴다. 서버에서 실행하는 도구로 하나씩 hub 계정에 연결한다. 옛 사용자의 이름과 기록은 API, 화면, 로그에 나오지 않는다. 연결이 끝나면 사용자 확인을 받고 지운다.
- 리포트를 직접 지우지 않는다. 사용자의 요구다.
