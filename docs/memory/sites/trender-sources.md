# trender 의 소스

기사를 모으는 소스 20개의 주소, 본문을 얻는 방법, 함정이다. 수집은 hub 가 하고 목록의 원본은 hub 레포의 `src/trender/collect/provider.rs` 다. 사이트의 동작은 [trender 문서](./trender.md)에 있다.

피드의 모양은 2026-06-23 에, GeekNews 는 2026-09-11 에 접속해서 확인한 것이다. 2026-12-27 에 hub 가 20개를 모두 읽었다.

## 목록

`id` 는 hub 의 `provider_key` 다. 바꾸면 hub 가 저장하지 않는다. 옛 DB 의 `sources.value` 는 Zenn 과 Qiita 가 `zenn:topic:ai`, `zenn:topic:llm`, `qiita:tag:ai`, `qiita:tag:llm` 이고, 나머지는 아래 피드 주소와 같다.

| id | 이름 | 언어 | 기업 | 목록 | 본문 |
| --- | --- | --- | --- | --- | --- |
| `zenn-ai` | Zenn | ja |  | JSON API, `topicname=ai` | 글마다 API 를 한 번 더 불러 `body_html` |
| `zenn-llm` | Zenn | ja |  | JSON API, `topicname=llm` | 위와 같다 |
| `qiita-ai` | Qiita | ja |  | JSON API, `tag:ai stocks:>30`, 20개 | 목록의 `rendered_body` |
| `qiita-llm` | Qiita | ja |  | JSON API, `tag:llm stocks:>30`, 20개 | 위와 같다 |
| `geeknews` | GeekNews | ko |  | `https://news.hada.io/rss/news` (Atom) | 기사 화면의 `#topic_contents`, `[itemprop="articleBody"]` |
| `aitimes` | AI타임스 | ko |  | `https://www.aitimes.com/rss/allArticle.xml` (RSS) | 기사 화면의 `#article-view-content-div` |
| `yozm` | 요즘IT | ko |  | `https://yozm.wishket.com/magazine/feed/` (RSS) | 피드의 `content:encoded` |
| `naver-d2` | Naver D2 | ko | naver | `https://d2.naver.com/d2.atom` (Atom) | 피드의 `content` |
| `kakaotech` | KakaoTech | ko | kakao | `https://tech.kakao.com/feed` (RSS) | 기사 화면의 `#__NUXT_DATA__` |
| `itmedia` | ITmedia AI+ | ja |  | `https://rss.itmedia.co.jp/rss/2.0/aiplus.xml` (RSS) | 기사 화면의 `#cmsBody`, `.l-block__main`, `#ArticleText`, `.inner` |
| `publickey` | Publickey | ja |  | `https://www.publickey1.jp/atom.xml` (Atom) | 기사 화면의 `div.entrybody`, `#maincol` |
| `hatena-it` | はてブ 人気 IT | ja |  | `https://b.hatena.ne.jp/hotentry/it.rss` (RDF) | 링크된 화면의 `article`, `main`, `#main`, `.entry-content` |
| `openai` | OpenAI News | en | openai | `https://openai.com/news/rss.xml` (RSS) | 기사 화면의 `article`, `main` |
| `anthropic` | Anthropic | en | anthropic | `https://raw.githubusercontent.com/tim-hilde/anthropic-rss/main/docs/rss.xml` (RSS) | 피드의 `description` |
| `huggingface` | HuggingFace | en |  | `https://huggingface.co/blog/feed.xml` (RSS) | 기사 화면의 `div.blog-content` |
| `deepmind` | DeepMind | en | google | `https://deepmind.google/blog/rss.xml` (RSS) | 기사 화면의 `div.rich-text` |
| `google-research` | Google Research | en | google | `https://research.google/blog/rss/` (RSS) | 기사 화면의 `div.rich-text` |
| `simon-willison` | Simon Willison | en |  | `https://simonwillison.net/atom/everything/` (Atom) | 피드의 `summary` |
| `raschka` | Ahead of AI | en |  | `https://magazine.sebastianraschka.com/feed` (RSS) | 피드의 `content:encoded` |
| `marktechpost` | MarkTechPost | en |  | `https://www.marktechpost.com/feed/` (RSS) | 피드의 `content:encoded` |

- 기업은 수집기가 아니라 hub 의 소스 행이 가진다. 기업이 있는 소스의 기사는 홈과 `/article` 의 목록에 나오지 않고 기업 화면에 나온다.
- 본문 자리가 여러 개면 순서와 상관없이 글이 가장 긴 요소를 쓴다. 바깥 요소를 함께 적으면 바깥 요소가 뽑힌다.
- 기사 화면을 읽는 소스는 피드의 본문을 쓰지 않는다. 본문을 못 읽으면 피드의 요약으로, 요약이 없으면 피드의 본문으로 대신한다. 이렇게 저장한 글은 이틀 동안 회차마다 3개까지 다시 읽는다.
- Meta AI 는 공식 피드를 찾지 못해 넣지 않았다.

## 소스별 함정

| id | 함정 |
| --- | --- |
| `zenn-ai` | 목록에는 본문이 없다. RSS 의 요약은 잘린 글이다. 두 주제에 같은 글이 많이 겹친다 |
| `zenn-llm` | 위와 같다 |
| `qiita-ai` | `likes_count:>N` 은 오류 없이 무시된다. `stocks:>N` 을 쓴다. 토큰 없이는 주소마다 한 시간에 60회다 |
| `qiita-llm` | 위와 같다. 한 글이 두 태그에 함께 나온다 |
| `geeknews` | 브라우저의 UA 가 아니면 403 을 준 적이 있다. 2026-12-27 에는 hub 의 UA 로 열렸다. 글 번호 뒤에 `.md` 를 붙인 주소는 410 으로 없어졌다([기록](../../bug/2026-09-11-trender-geeknews-410.md)). 피드의 본문은 짧은 요약이다. 댓글은 본문 자리 밖에 있다 |
| `aitimes` | 날짜가 `YYYY-MM-DD HH:MM:SS` 이고 시간대가 없다. 한국 시각이다([기록](../../bug/2026-07-01-trender-published-at-timezone.md)). 본문에 음성 안내 문구와 사진 설명이 섞인다 |
| `yozm` | 글마다 있어야 할 날짜와 글쓴이가 없다. 발행 시각은 비고 정렬에는 수집 시각을 쓴다. 본문이 두 번 이스케이프돼 있고 앞에 `<![CDATA[` 가 남는다 |
| `naver-d2` | 날짜는 `updated` 에 있고 시간대가 없던 적이 있다. 기사 화면은 JavaScript 로 그려 빈 틀만 온다. 발표 영상과 슬라이드 글은 본문이 짧다 |
| `kakaotech` | 화면에 보이는 HTML 에는 본문이 없다. 함께 온 데이터에서 가장 긴 HTML 글자를 고른다. 끝에 `/` 를 붙인 피드 주소는 HTML 로 이동시키므로 쓰지 않는다 |
| `itmedia` | 링크가 여러 하위 도메인으로 간다. 옛 양식의 기사는 Shift_JIS 이고 응답 머리글에 문자 집합이 없어 `meta` 를 읽는다. 긴 글은 여러 쪽으로 나뉘는데 첫 쪽만 읽는다. 본문 자리에 광고와 관련 기사가 섞인다 |
| `publickey` | 피드의 `content` 는 전문처럼 보이지만 중간에서 잘린다. `#maincol` 은 `div.entrybody` 를 감싸는 바깥 요소다 |
| `hatena-it` | 여러 사이트의 글을 모은 목록이라 본문의 자리와 문자 집합이 글마다 다르고, 접속을 막는 곳도 있다. 못 읽으면 건너뛰지 않고 요약을 보낸다. 피드의 `content:encoded` 는 북마크 버튼이 든 묶음이라 본문이 아니다. AI 와 무관한 글이 많다 |
| `openai` | 기사 화면이 403 을 준 적이 있다. 그때는 한두 문장의 요약만 저장된다. 피드에 2015년부터의 글이 모두 있다 |
| `anthropic` | 공식 피드가 없어 다른 사람이 만든 미러를 쓴다. 최근 20개만 있고, 미러가 멈춰도 응답은 정상이다. 시각은 늘 0시다 |
| `huggingface` | 피드에 요약이 없다. 본문을 못 읽으면 빈 본문으로 저장된다. 피드에 2020년부터의 글이 모두 있다 |
| `deepmind` | 원문은 `class` 값에 따옴표가 없다. 정규식으로 찾지 않는다 |
| `google-research` | 피드의 `description` 은 요약이 아니라 분류 이름이다. 본문을 못 읽으면 이 이름이 본문으로 저장된다 |
| `simon-willison` | `content` 가 없고 `summary` 에 전문이 있다. 링크 끝에 `#atom-everything` 이 붙는다. 짧은 글은 원래 짧다 |
| `raschka` | 유료 글은 앞부분만 있고 `Read more` 로 끝난다. `description` 은 아주 짧다 |
| `marktechpost` | `description` 은 발췌이고 `content:encoded` 가 전문이다. 끝에 홍보 문구가 붙는다 |

## 수집기의 규칙

- 발행한 지 14일이 넘은 글을 버린다. 이 제한이 없을 때 OpenAI 와 HuggingFace 의 지난 글이 매시간 들어왔다. 발행 시각이 없는 글은 남긴다.
- 한 번에 소스마다 15개까지 저장한다. 이미 저장된 주소는 본문을 받지 않는다.
- 시간대가 없는 날짜는 한국어와 일본어면 `+09:00`, 영어면 UTC 로 읽는다. 실행하는 컴퓨터의 시간대에 기대지 않는다.
- 발행 시각이 10분 넘게 미래면 틀린 것으로 보고 비운다. 비우지 않으면 그 글이 목록의 맨 위에 머문다.
- 피드가 아닌 응답은 실패로 본다. 소스마다의 결과는 hub 의 실행 기록에 남고, 실패한 소스는 마지막 수집 시각이 멈춘다.
- 이 서버의 내부 망으로 가는 주소와 리다이렉트는 읽지 않는다.
- 한 사이트가 세 번 잇달아 본문을 주지 않으면 그 회차에는 더 묻지 않는다. 요약만 저장된 글은 피드에 남아 있는 이틀 동안만 다시 읽고, 그 뒤에는 그대로 남는다.

## 소스를 더하거나 고칠 때

1. 피드의 형식, 전문이 있는지, 날짜에 시간대가 있는지, 지난 글을 모두 주는지 확인한다.
2. hub 의 `provider.rs` 표에 한 줄을 더한다.
3. hub 의 소스 표에 같은 `provider_key` 를 넣는다. 이름은 `src/shared/trender/lib/source-label.ts` 에 더한다.
4. hub 의 미리 보기(`dryRun`)로 저장하지 않고 읽어 본다. 방법은 hub 레포의 `docs/memory/trender-operations.md` 5절에 있다.

이미 쓰는 소스의 기사 주소를 다듬지 않는다. 예를 들어 Simon Willison 의 `#` 뒤를 떼려면 저장된 행도 함께 고쳐야 한다. 그러지 않으면 같은 글이 다시 들어온다.

## 아직 없는 것

- 여러 쪽으로 나뉜 ITmedia 기사 잇기
- 본문에 섞인 음성 안내, 광고, 관련 기사, 홍보 문구 빼기
- Anthropic 미러가 멈췄을 때의 알림. 새 글이 없는 것도 정상이라 `GET /api/trender/sources/status` 로는 드러나지 않는다
- 유료 글의 앞부분만 온 것을 표시하기
