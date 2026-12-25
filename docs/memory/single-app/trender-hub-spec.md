# trender 를 hub 로 옮기는 스키마와 API 스펙

작성: 2026-12-25. 상태: 사용자 결정을 반영했다. hub 의 `compose.yml` 과 같은 버전의 MySQL 에서 합성 데이터로 3절의 DDL 과 8절의 이전을 처음부터 끝까지 실행했다. 지금 앱의 조회와 새 API 의 비교, 연결 도구, 다시 전환까지 했다. 운영 데이터로는 아무것도 실행하지 않았다. 자세한 상태는 [10절](#10-확인하지-못한-것)에 있다.

읽는 사람은 hub(Rust) 담당자다. 이 문서만으로 테이블, API, 수집 webhook, 데이터 이전을 구현할 수 있게 썼다. 경로는 저장소 기준이다. `apps/trender/...` 는 지금 앱이고 `src/...` 와 `database/...` 는 hub 다.

## 1. 범위와 결정

### 옮기는 이유와 범위

- trender 는 지금 자기 MySQL 을 직접 읽는다. DB 를 hub 가 가지고, 화면은 hub API 만 부르게 바꾼다.
- 기사 수집은 외부 프로그램이 한다. 결과를 hub 의 webhook 으로 보낸다. hub 는 받아서 저장만 한다.
- 번역, 키워드 추출, 리포트 생성은 2026-07 부터 꺼져 있다. 새로 만들지 않고, 화면에 나오던 기존 데이터는 계속 보여 준다.
- 이 문서에 없는 것: 수집기 구현, 화면 구현, 리포트 생성, 소스 관리 화면.

### 정한 것

2026-12-25 에 사용자가 정했다. 고르지 않은 방법도 이유와 함께 적는다.

| 항목 | 정한 것 |
| --- | --- |
| 로그인 | hub 로그인 |
| 홈의 키워드 칸과 리포트 칸 | 없앤다 |
| 수집 | GitHub Actions 에서 한 시간마다 실행하고 webhook 으로 보낸다 |
| 화면의 목록 캐시 | 60초 |
| 기존 북마크와 읽음 기록 | 주인과 연결하지 않은 채로 옮긴다. 나중에 사용자가 도구의 질문에 답하면서 hub 계정에 연결한다 |
| 기사의 한국어 번역 본문 | 옮기지 않고 원본 dump 를 보관한다 |
| 수집기가 저장된 주소를 아는 방법 | hub 에 확인용 API 를 둔다 |
| 마지막 수신 시각을 볼 역할 | `admin`, `operator` |

로그인:

- trender 화면에는 GitHub 버튼만 둔다. blog 와 같다. Google 로그인은 Gmail 과 Drive 권한까지 묻기 때문이다(`src/config.rs`). 다른 사이트에서 Google 로 로그인한 사람은 그 세션을 그대로 쓴다.
- trender 의 `sessions` 는 옮기지 않는다. `users` 는 기록이 있는 사용자의 id 와 이름만 옮긴다(8절 6단계).
- hub 의 세션은 모든 사이트가 함께 쓴다. 9절의 본문 정화 시험을 통과한 뒤에 로그인을 켠다.
- 고르지 않은 방법: trender 전용 로그인을 따로 두기. 계정을 두 곳에서 관리해야 한다.

홈의 키워드 칸과 리포트 칸:

- 키워드 순위와 최근 리포트 목록을 뺀다. 같은 구역에 있는 기업별 기사 수와 마지막 수집 시각은 남는다. `GET /api/trender/summary` 는 이 둘만 준다.
- 이미 공유된 리포트 주소가 열리도록 리포트의 테이블과 조회 API 는 남긴다.
- 기사 상세의 키워드는 지금처럼 보인다. 키워드 테이블도 옮긴다.

기존 북마크와 읽음 기록:

- 지금 trender 의 사용자를 **이전 사용자**라고 부른다. 이전 사용자와 기록은 `trender_legacy_` 로 시작하는 테이블 두 개에 넣고(4절), 연결하면 그 사람의 북마크와 읽음 기록이 된다(8절 9단계).
- 이전 사용자의 이름과 기록은 어떤 API 에도 나오지 않는다. 서버에서 실행하는 연결 도구만 읽는다.
- 고르지 않은 방법: 이름으로 자동 연결하기는 두 DB 를 잇는 값이 없어 남의 기록이 붙을 수 있다. 관리 화면에서 연결하기는 이전 사용자가 한 명일 가능성이 높아 만들지 않는다.

기사의 한국어 번역 본문(`content_translated_ko`):

- 지금 화면은 원문만 그린다(`apps/trender/app/article/[id]/page.tsx`).
- 고르지 않은 방법: 컬럼째 옮기기. 읽는 곳이 없는 큰 본문이 남는다. 기사 id 를 유지하므로 나중에 dump 에서 채울 수 있다.

수집기가 저장된 주소를 아는 방법:

- hub 에 `POST /api/trender/ingest/check` 를 둔다.
- 고르지 않은 방법: 수집기가 보낸 주소를 스스로 기억하기. GitHub Actions 는 실행할 때마다 새 환경이라 기억을 따로 보관해야 한다.

화면의 목록 캐시:

- hub 는 수신 뒤에 아무것도 하지 않는다. 수집은 한 시간에 한 번이라 60초 차이는 드러나지 않는다.
- 고르지 않은 방법: 수신 뒤 hub 가 화면 서버에 갱신을 요청하기. hub 가 앱을 부르는 첫 코드이고 공유 비밀과 실패 처리가 늘어난다.

### 지금과 달라지는 동작

| 동작 | 지금 | 바뀐 뒤 | 이유 |
| --- | --- | --- | --- |
| 북마크 목록의 순서 | 발행일이 없는 기사만 9시간 앞선 것으로 정렬 | 기사 목록과 같은 순서 | 목록끼리 순서를 맞춘다 |
| 제목 검색의 `%`, `_` | 모든 글자로 해석 | 글자 그대로 찾는다 | 블로그 검색과 같다 |
| 기사 목록의 다음 페이지 | 20개가 차면 항상 있다고 답한다 | 실제로 더 있을 때만 있다고 답한다 | 빈 페이지를 한 번 더 부르지 않는다 |
| 같은 시각에 만든 리포트의 순서 | 정해지지 않음 | id 가 큰 것이 먼저 | 새로 고칠 때 순서가 바뀌지 않는다 |
| 61번째 리포트부터 | 볼 방법이 없음 | `page` 로 볼 수 있다 | hub 의 기본 목록 형식을 쓴다 |
| 읽음과 북마크 표시 | 사용자의 모든 id 를 한 번에 받는다 | 화면에 있는 기사와 리포트의 id 만 물어본다 | 읽을수록 응답이 커진다 |
| 로그인하지 않은 표시 조회 | 빈 목록 | 401. 화면은 부르지 않는다 | hub 의 다른 개인 API 와 같다 |
| 북마크 목록 | 전부를 한 번에 | 20개씩 이어서 | 북마크가 늘어도 응답 크기가 같다 |
| 홈과 목록의 캐시 | 30분 | 60초 | 수신 뒤 따로 갱신하지 않는다 |
| 홈의 키워드 순위와 최근 리포트 | 보인다 | 없다 | 1절에서 정했다 |
| 예전에 남긴 북마크와 읽음 | 보인다 | 계정을 연결한 뒤에 보인다 | 이전 사용자와 hub 계정을 이을 값이 없다 |

- 북마크 목록의 순서가 다른 이유는 `apps/trender/entities/favorite/favorite.repo.ts` 의 정렬에 시간대 보정이 빠져 있기 때문이다.
- 검색어의 이스케이프는 블로그 검색과 같은 함수를 쓴다(`src/like.rs` 의 `containing`).
- 제목 검색은 인덱스를 쓰지 못한다. 검색어는 100자까지 받고 IP 마다 분당 30회로 제한한다(6절).

## 2. 옮길 테이블과 버릴 테이블

지금 테이블 11개의 기준은 `apps/trender/entities/db/schema.ts` 다.

| 지금 테이블 | 처리 | hub 테이블 | 이유 |
| --- | --- | --- | --- |
| `sources` | 옮김 | `trender_sources` | 기업 구분, 소스 선택, 수집 등록에 쓴다 |
| `articles` | 옮김 | `trender_articles` | 화면의 본문 |
| `keywords_extracted` | 옮김 | `trender_article_keywords` | 기사 상세에 나온다 |
| `reports` | 옮김 | `trender_reports` | 리포트 화면 |
| `report_items` | 옮김 | `trender_report_items` | 본문의 `[#3]` 을 기사 링크로 바꾸는 데 쓴다 |
| `favorites` | 옮김 | `trender_legacy_marks`. 연결하면 `trender_article_bookmarks`, `trender_report_bookmarks` 에도 넣는다 | 주인을 모르는 채로 보관한다. hub 사용자의 북마크는 나누어 FK 를 건다 |
| `article_views` | 옮김 | `trender_legacy_marks`. 연결하면 `trender_article_views` 에도 넣는다 | 읽음 표시 |
| `users` | 일부만 옮김 | `trender_legacy_users` | 로그인은 hub 계정을 쓴다. 기록이 있는 사용자의 id 와 이름은 주인을 알아보는 데 쓴다 |
| `sessions` | 버림 | `session` (있는 테이블) | 옮겨도 로그인이 이어지지 않는다 |
| `app_locks` | 버림 | 없음 | 수집이 겹쳐 도는 것을 막던 잠금이다. 수집기가 맡는다 |
| `source_stats` | 버림 | 없음 | 읽거나 쓰는 코드가 없다 |

옮기는 테이블에서 버리는 컬럼:

| 컬럼 | 이유 |
| --- | --- |
| `sources.kind` | 소스를 찾을 때만 썼다. 이제 `provider_key` 로 찾는다 |
| `sources.stage`, `promoted_at`, `created_at` | 읽는 코드가 없다 |
| `sources.lang` | 쓰기만 한다. 언어로 거를 때는 기사의 언어를 본다 |
| `articles.content_translated_ko` | 읽는 화면이 없다. 1절에 적었다 |
| `articles.translated_at`, `keywords_extracted_at` | 꺼진 작업의 진행 표시다 |
| `keywords_extracted.score`, `created_at` | 읽는 코드가 없다 |
| `reports` 의 `title_translated_ko`, `markdown_translated_ko`, `translated_at` | 채우는 코드가 없다 |
| `report_items.id` | `(report_id, citation_number)` 로 구분된다 |
| `users.created_at`, `favorites.id`, `created_at`, `article_views.id`, `viewed_at` | 읽는 코드가 없다. 목록은 기사 순서로 나온다 |

버린 값은 원본 dump 에 남는다. 기사와 리포트의 dump 는 지우지 않는다. 사용자 기록의 dump 는 전환이 안정되면 지운다(8절 8단계).

## 3. DDL

- `database/schema.sql` 의 형식을 따랐다. 테이블은 `tags` 와 `user` 사이에 넣는다. FK 와 인덱스는 그 파일의 끝에서 두 번째 줄 하나에 모두 모여 있다. 그 줄 다음, `mail_messages` 의 전문 색인을 만드는 마지막 줄 앞에 한 문장씩 넣는다.
- 이미 있는 DB 에는 아래 전문을 그대로 실행한다. 새 테이블만 만들고 기존 테이블은 바꾸지 않는다.
- 이름은 모두 `trender_` 로 시작한다. 접두사가 없으면 `user` 와 `users` 처럼 헷갈리고, FK 이름은 DB 전체에서 겹칠 수 없다.
- enum 대신 varchar 를 쓰고 값은 Rust enum 으로 검사한다.

```sql
CREATE TABLE `trender_article_bookmarks` (
	`user_id` varchar(36) NOT NULL,
	`article_id` bigint NOT NULL,
	CONSTRAINT `trender_article_bookmarks_user_id_article_id_unique` UNIQUE(`user_id`,`article_id`)
);
CREATE TABLE `trender_article_keywords` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`article_id` bigint NOT NULL,
	`keyword` varchar(191) NOT NULL,
	CONSTRAINT `trender_article_keywords_id` PRIMARY KEY(`id`)
);
CREATE TABLE `trender_article_views` (
	`user_id` varchar(36) NOT NULL,
	`article_id` bigint NOT NULL,
	CONSTRAINT `trender_article_views_user_id_article_id_unique` UNIQUE(`user_id`,`article_id`)
);
CREATE TABLE `trender_articles` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`source_id` bigint NOT NULL,
	`url` varchar(768) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
	`lang` varchar(10) NOT NULL,
	`title_original` varchar(512) NOT NULL,
	`title_translated_ko` varchar(512),
	`content_original` longtext,
	`published_at` datetime(3),
	`fetched_at` timestamp(3) NOT NULL DEFAULT (now()),
	`sort_at` datetime(3) NOT NULL,
	CONSTRAINT `trender_articles_id` PRIMARY KEY(`id`),
	CONSTRAINT `trender_articles_url_unique` UNIQUE(`url`)
);
CREATE TABLE `trender_legacy_marks` (
	`legacy_user_id` varchar(36) NOT NULL,
	`kind` varchar(20) NOT NULL,
	`target_id` bigint NOT NULL,
	`is_added` boolean NOT NULL DEFAULT false,
	CONSTRAINT `trender_legacy_marks_legacy_user_id_kind_target_id_unique` UNIQUE(`legacy_user_id`,`kind`,`target_id`)
);
CREATE TABLE `trender_legacy_users` (
	`id` varchar(36) NOT NULL,
	`name` varchar(64) NOT NULL,
	`user_id` varchar(36),
	CONSTRAINT `trender_legacy_users_id` PRIMARY KEY(`id`)
);
CREATE TABLE `trender_report_bookmarks` (
	`user_id` varchar(36) NOT NULL,
	`report_id` bigint NOT NULL,
	CONSTRAINT `trender_report_bookmarks_user_id_report_id_unique` UNIQUE(`user_id`,`report_id`)
);
CREATE TABLE `trender_report_items` (
	`report_id` bigint NOT NULL,
	`citation_number` int NOT NULL,
	`article_id` bigint NOT NULL,
	CONSTRAINT `uq_trender_report_items_report_number` UNIQUE(`report_id`,`citation_number`)
);
CREATE TABLE `trender_reports` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`kind` varchar(20) NOT NULL,
	`lang` varchar(10) NOT NULL,
	`vendor` varchar(20),
	`period_start` date NOT NULL,
	`period_end` date NOT NULL,
	`title` varchar(512) NOT NULL,
	`markdown` longtext NOT NULL,
	`created_at` timestamp(3) NOT NULL DEFAULT (now()),
	CONSTRAINT `trender_reports_id` PRIMARY KEY(`id`)
);
CREATE TABLE `trender_sources` (
	`id` bigint AUTO_INCREMENT NOT NULL,
	`provider_key` varchar(64),
	`value` varchar(512) NOT NULL,
	`vendor` varchar(20),
	`last_received_at` timestamp(3),
	CONSTRAINT `trender_sources_id` PRIMARY KEY(`id`),
	CONSTRAINT `trender_sources_provider_key_unique` UNIQUE(`provider_key`)
);
ALTER TABLE `trender_article_bookmarks` ADD CONSTRAINT `trender_article_bookmarks_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_article_bookmarks` ADD CONSTRAINT `trender_article_bookmarks_article_id_trender_articles_id_fk` FOREIGN KEY (`article_id`) REFERENCES `trender_articles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_article_keywords` ADD CONSTRAINT `trender_article_keywords_article_id_trender_articles_id_fk` FOREIGN KEY (`article_id`) REFERENCES `trender_articles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_article_views` ADD CONSTRAINT `trender_article_views_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_article_views` ADD CONSTRAINT `trender_article_views_article_id_trender_articles_id_fk` FOREIGN KEY (`article_id`) REFERENCES `trender_articles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_articles` ADD CONSTRAINT `trender_articles_source_id_trender_sources_id_fk` FOREIGN KEY (`source_id`) REFERENCES `trender_sources`(`id`) ON DELETE no action ON UPDATE no action;
ALTER TABLE `trender_legacy_marks` ADD CONSTRAINT `trender_legacy_marks_legacy_user_id_trender_legacy_users_id_fk` FOREIGN KEY (`legacy_user_id`) REFERENCES `trender_legacy_users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_legacy_users` ADD CONSTRAINT `trender_legacy_users_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE set null ON UPDATE no action;
ALTER TABLE `trender_report_bookmarks` ADD CONSTRAINT `trender_report_bookmarks_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_report_bookmarks` ADD CONSTRAINT `trender_report_bookmarks_report_id_trender_reports_id_fk` FOREIGN KEY (`report_id`) REFERENCES `trender_reports`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_report_items` ADD CONSTRAINT `trender_report_items_report_id_trender_reports_id_fk` FOREIGN KEY (`report_id`) REFERENCES `trender_reports`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `trender_report_items` ADD CONSTRAINT `trender_report_items_article_id_trender_articles_id_fk` FOREIGN KEY (`article_id`) REFERENCES `trender_articles`(`id`) ON DELETE no action ON UPDATE no action;
CREATE INDEX `idx_trender_article_bookmarks_article` ON `trender_article_bookmarks` (`article_id`);
CREATE INDEX `idx_trender_article_keywords_article` ON `trender_article_keywords` (`article_id`);
CREATE INDEX `idx_trender_article_views_article` ON `trender_article_views` (`article_id`);
CREATE INDEX `idx_trender_articles_lang_sort` ON `trender_articles` (`lang`,`sort_at`);
CREATE INDEX `idx_trender_articles_source_sort` ON `trender_articles` (`source_id`,`sort_at`);
CREATE INDEX `idx_trender_articles_source_lang_sort` ON `trender_articles` (`source_id`,`lang`,`sort_at`);
CREATE INDEX `idx_trender_articles_fetched_source` ON `trender_articles` (`fetched_at`,`source_id`);
CREATE INDEX `idx_trender_legacy_users_user` ON `trender_legacy_users` (`user_id`);
CREATE INDEX `idx_trender_report_bookmarks_report` ON `trender_report_bookmarks` (`report_id`);
CREATE INDEX `idx_trender_report_items_article` ON `trender_report_items` (`article_id`);
CREATE INDEX `idx_trender_reports_vendor_lang_created` ON `trender_reports` (`vendor`,`lang`,`created_at`);
CREATE INDEX `idx_trender_reports_kind_created` ON `trender_reports` (`kind`,`created_at`);
```

적용하기 전에 볼 것:

- **예전 TypeScript 판의 `db:push` 가 이 테이블을 지울 수 있다.** 그 판의 `db/schema.ts` 에 없는 테이블은 삭제 대상으로 잡힌다. 같은 테이블을 그 파일에도 넣거나, 운영 DB 에 `db:push` 를 더 쓰지 않기로 하고 스크립트를 막은 뒤에 만든다. 그 파일에 넣더라도 테이블은 반드시 위 DDL 로 먼저 만든다. 그 판의 drizzle-orm 0.45 는 varchar 의 정렬 규칙을 적을 수 없어, `db:push` 로 만들면 `url` 이 대소문자를 구분하지 않는다.
- `user_id` 의 문자 정렬 규칙은 `user.id` 와 같아야 한다. 다르면 FK 를 만들 때 실패한다. 운영 DB 와 시험용 DB 에서 각각 `SHOW CREATE TABLE user` 와 `SELECT @@collation_database` 를 확인하고, 둘이 다르면 `user_id` 네 곳에 `user.id` 의 규칙을 적는다. 시험용 DB 는 서버 기본값으로 만들어져(`deploy/prepare-test.sh`) 운영과 다를 수 있다. FK 에서 실패하면 테이블은 이미 만들어져 있으므로, 새로 만든 `trender_` 테이블만 지우고 다시 실행한다.
- 로컬 컨테이너는 `schema.sql` 을 처음 만들 때만 읽는다. 고친 뒤 컨테이너를 다시 만들어야 `sqlx::query!` 가 컴파일된다.
- 시험용 DB 에도 같은 DDL 을 넣는다. 코드를 배포하기 전에 넣어야 그 사이에 500 이 나지 않는다. 배포 뒤의 자동 확인은 이 테이블을 읽지 않으므로, 배포한 뒤 `GET /api/trender/sources?lang=ko` 가 200 인지 직접 본다.

## 4. 컬럼 설명과 기존 컬럼

시각은 모두 UTC 다. "그대로" 는 값을 바꾸지 않고 옮긴다는 뜻이다. id 는 세 테이블(`trender_sources`, `trender_articles`, `trender_reports`)에서 반드시 유지한다. `/article/<id>` 와 `/report/<id>` 주소, 인용, 북마크가 이 값을 쓴다.

### trender_sources

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `id` | 소스 번호 | `sources.id` 그대로 |
| `provider_key` | 수집기가 보내는 `providerId` | 없음. 8절 3단계에서 채운다 |
| `value` | 피드 주소나 `zenn:topic:ai` 같은 값 | `sources.value` 그대로 |
| `vendor` | 기업 소스면 기업, 아니면 NULL | `sources.vendor` 그대로 |
| `last_received_at` | 정상적인 수집 요청을 마지막으로 받은 시각 | `sources.last_used_at` 에서 9시간을 뺀다 |

- `provider_key` 가 있는 소스만 기사를 받는다. 예전 수집기가 만든 소스는 NULL 이다.
- 화면은 `value` 에서 표시 이름을 만든다(`apps/trender/lib/utils.ts`).
- `vendor` 는 `openai`, `anthropic`, `google`, `naver`, `kakao` 중 하나다.
- `last_received_at` 은 새 기사가 없어도 갱신한다. 보낸 항목이 모두 거절됐으면 갱신하지 않는다. 원본의 `last_used_at` 에는 KST 시각이 저장돼 있다.

피드 주소가 바뀌면 새 소스를 만들지 않고 `value` 를 고친다. 새 수집 대상은 행을 직접 추가한다. 등록 화면과 API 는 만들지 않는다.

### trender_articles

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `id` | 기사 번호 | `articles.id` 그대로 |
| `source_id` | 소스 | `articles.source_id` 그대로 |
| `url` | 원문 주소. 중복을 가리는 값 | `articles.url` 그대로 |
| `lang` | `ko`, `ja`, `en` | `articles.lang` (enum 을 varchar 로) |
| `title_original` | 원문 제목 | `articles.title_original` 그대로 |
| `title_translated_ko` | 한국어 번역 제목 | `articles.title_translated_ko` 그대로 |
| `content_original` | 원문 본문. HTML 이나 Markdown | `articles.content_original` (mediumtext 를 longtext 로) |
| `published_at` | 발행 시각. 모르면 NULL | `articles.published_at`. 일부 행은 9시간을 뺀다(8절 4단계) |
| `fetched_at` | hub 가 저장한 시각 | `articles.fetched_at` 의 같은 순간 |
| `sort_at` | 목록의 정렬 기준. `published_at`, 없으면 `fetched_at` | 없음. 쿼리에서 계산하던 값이다 |

- 같은 글을 두 소스가 보내면 먼저 넣은 소스에 속한다.
- `url` 은 대소문자를 구분하고 정규화하지 않는다.
- `title_original` 에는 HTML 문자 참조가 섞여 있다. 화면이 푼다.
- `title_translated_ko` 는 제목 검색에만 쓴다. 새 기사는 NULL 이다.
- `content_original` 은 받은 그대로 저장한다. 화면이 정화한 뒤에 그린다(9절).
- `sort_at` 은 INSERT 할 때 Rust 에서 계산해 넣는다. `fetched_at` 도 같은 `Timestamp::now()` 값을 직접 넣어 둘이 어긋나지 않게 한다. 생성 컬럼을 쓰지 않는 이유는 TIMESTAMP 를 DATETIME 으로 바꾼 결과가 접속의 시간대에 따라 달라지기 때문이다.
- `published_at` 을 고치면 `sort_at` 도 함께 고친다.
- `url` 에만 정렬 규칙을 적은 이유: MySQL 의 기본 규칙(`utf8mb4_0900_ai_ci`)은 대소문자와 악센트를 구분하지 않아 다른 주소를 중복으로 본다. `utf8mb4_0900_bin` 은 글자가 모두 같을 때만 중복이므로, 원본에서 유일했던 주소는 옮긴 뒤에도 유일하다. sqlx 0.9 는 이 컬럼을 `String` 으로 읽는다.
- 768자는 utf8mb4 에서 인덱스 길이의 한도인 3,072바이트다. 늘리거나 다른 컬럼과 묶을 수 없다.

### trender_article_keywords

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `id` | 추출한 순서. 상세 화면이 이 순서로 보여 준다 | `keywords_extracted.id` 그대로 |
| `article_id` | 기사 | `keywords_extracted.article_id` 그대로 |
| `keyword` | 키워드 | `keywords_extracted.keyword` 그대로 |

한 기사에 같은 키워드가 여러 번 있으면 먼저 넣은 것만 옮긴다.

### trender_reports

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `id` | 리포트 번호 | `reports.id` 그대로 |
| `kind` | `daily`, `weekly` | `reports.kind` |
| `lang` | `ko`, `ja`, `en` | `reports.lang` |
| `vendor` | 기업 리포트면 기업, 일반 리포트면 NULL | `reports.vendor` 그대로 |
| `period_start`, `period_end` | 화면에 나오는 기간. 날짜만 있다 | 같은 이름 그대로 |
| `title`, `markdown` | 제목과 본문 | 같은 이름 그대로 |
| `created_at` | 정렬 기준 | `reports.created_at` 의 같은 순간 |

- `markdown` 에는 `[#번호]` 모양의 인용이 있다.
- `created_at` 은 정렬에만 쓴다. 나중에 채운 리포트는 실제 생성 시각이 아니라 기간의 끝에 맞춘 값이다.

`(kind, 기간, lang, vendor)` 유일 키는 두지 않는다. hub 에는 리포트를 쓰는 코드가 없고, 지금 유일 키는 `vendor` 가 NULL 인 일반 리포트의 중복을 막지 못했다. 중복이 남아 있으면 유일 키 때문에 화면에 나오던 리포트를 지워야 한다. 리포트 생성을 다시 켤 때 정한다.

### trender_report_items

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `report_id` | 리포트 | `report_items.report_id` 그대로 |
| `citation_number` | 본문의 `[#번호]` 와 짝인 번호 | `report_items.rank` 그대로 |
| `article_id` | 인용한 기사 | `report_items.article_id` 그대로 |

번호는 다시 매기지 않는다. `rank` 는 MySQL 예약어라 이름을 바꿨다.

### 사용자 테이블 세 개

| 테이블과 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `trender_article_bookmarks.user_id`, `article_id` | 기사를 북마크했다 | `favorites.user_id`, `target_id` |
| `trender_report_bookmarks.user_id`, `report_id` | 리포트를 북마크했다 | `favorites.user_id`, `target_id` |
| `trender_article_views.user_id`, `article_id` | 기사를 열었다 | `article_views.user_id`, `article_id` |

`user_id` 는 hub 의 `user.id` 다. 이전할 때는 비어 있고, 이전 사용자를 연결하면 그 기록이 들어온다(8절 9단계). 기사와 리포트의 id 는 그대로다. 사용자를 지우면 함께 지워진다. 행이 있는지만 의미가 있어 시각 컬럼을 두지 않았다. `post_tags` 처럼 PK 없이 두 컬럼의 유일 키만 둔다.

### 이전 사용자 테이블 두 개

| 컬럼 | 뜻 | 기존 컬럼 |
| --- | --- | --- |
| `trender_legacy_users.id` | 이전 사용자 | `users.id` 그대로 |
| `trender_legacy_users.name` | 이전 이름. 누구인지 알아보는 데만 쓴다 | `users.username` 그대로 |
| `trender_legacy_users.user_id` | 연결한 hub 계정. NULL 이면 연결하지 않은 것이다 | 없음 |
| `trender_legacy_marks.legacy_user_id` | 기록의 주인 | `favorites.user_id`, `article_views.user_id` |
| `trender_legacy_marks.kind` | `article_bookmark`, `report_bookmark`, `article_view` | `favorites.target_type`, 읽음은 테이블이 다르다 |
| `trender_legacy_marks.target_id` | 기사나 리포트의 id | `favorites.target_id`, `article_views.article_id` |
| `trender_legacy_marks.is_added` | 연결하면서 hub 계정에 새로 넣은 기록이다 | 없음 |

- 연결해도 이 테이블의 기록은 그대로 둔다. 그래서 되돌리거나 다른 계정에 다시 연결할 수 있다.
- 되돌릴 때는 `is_added` 인 기록만 hub 계정에서 지운다. 연결하기 전부터 그 계정에 있던 북마크는 남는다.
- `target_id` 에는 FK 를 걸지 않는다. 원본에는 지워진 리포트를 가리키는 북마크가 있을 수 있고, 그것도 보관해서 몇 개인지 알린다. 세 종류를 한 테이블에 둘 수 있는 것도 이 때문이다.
- hub 계정을 지우면 `user_id` 가 NULL 이 되어 연결하지 않은 상태로 돌아간다. 계정에 넣은 북마크와 읽음은 계정과 함께 지워진다.
- 읽는 코드는 연결 도구뿐이다. 라우트, 화면, 로그에서 이 두 테이블을 읽거나 적지 않는다.
- 연결을 모두 확인하면 사용자 확인을 받고 `DELETE FROM trender_legacy_users` 로 두 테이블을 비운다. 개인정보라서 오래 두지 않는다. 비운 뒤에는 되돌릴 수 없다.

## 5. 인덱스와 조회

보조 인덱스 끝에는 PK 가 붙으므로 `(lang, sort_at)` 만으로 `sort_at DESC, id DESC` 순서를 읽을 수 있다.

| 인덱스 | 쓰는 조회 |
| --- | --- |
| `trender_sources` PK | 기사 목록과 상세의 소스 조인 |
| `trender_sources_provider_key_unique` | webhook 이 `providerId` 로 소스를 찾는다 |
| `trender_articles` PK | 기사 상세, 북마크 목록 |
| `trender_articles_url_unique` | webhook 의 중복 건너뛰기, `/ingest/check` |
| `idx_trender_articles_lang_sort` | 언어별 기사 목록, 기간 조건, 제목 검색 |
| `idx_trender_articles_source_sort` | 기업별 기사 목록(소스 id 로 거를 때) |
| `idx_trender_articles_source_lang_sort` | 소스 선택지, 소스를 고른 기사 목록 |
| `idx_trender_articles_fetched_source` | 홈의 기업별 기사 수, 마지막 수집 시각 |
| `idx_trender_article_keywords_article` | 기사 상세의 키워드 |
| `idx_trender_reports_vendor_lang_created` | 일반 리포트 목록(`/report`) |
| `idx_trender_reports_kind_created` | 기업 리포트 목록(`/vendor/report/<kind>`) |
| `uq_trender_report_items_report_number` | 리포트 상세의 인용 |
| `trender_article_bookmarks_user_id_article_id_unique` | 북마크 표시, 북마크 목록, 추가와 삭제 |
| `trender_report_bookmarks_user_id_report_id_unique` | 북마크 표시, 추가와 삭제 |
| `trender_article_views_user_id_article_id_unique` | 읽음 표시, 추가 |
| `trender_legacy_marks_legacy_user_id_kind_target_id_unique` | 연결 도구가 한 사람의 기록을 읽는다 |

소스 선택지는 소스마다 그 언어의 기사가 하나라도 있는지 본다. 소스를 고른 목록은 소스가 하나면 정렬 없이 읽고, 여러 개면 모아서 정렬한다.

아래 다섯 개는 조회용이 아니라 FK 용이다. 적지 않으면 MySQL 이 FK 이름으로 만든다.

- `idx_trender_article_bookmarks_article`
- `idx_trender_article_views_article`
- `idx_trender_legacy_users_user`
- `idx_trender_report_bookmarks_report`
- `idx_trender_report_items_article`

인덱스를 두지 않은 곳:

- 제목 검색은 `%검색어%` 라서 인덱스로 찾지 못한다. 언어 하나의 기사를 최신순으로 읽으며 거르고, 요청 한도로 막는다.
- 구글처럼 소스가 둘인 기업의 목록은 두 소스의 기사를 모아 정렬한다.
- `trender_sources` 의 `vendor` 에는 두지 않는다. 테이블이 작다.

## 6. API

### 공통

- 주소는 모두 `/api/trender` 로 시작한다. JSON 필드와 쿼리 이름은 camelCase 다.
- `/api/trender` 의 성공 응답은 `{ "success": true, "data": ... }`, 실패 응답은 `{ "success": false, "error": { "code", "message" } }` 다(`src/response.rs`, `src/error.rs`).
- 시각은 `2026-01-01T00:00:00.000Z` 형식의 UTC, 날짜(`periodStart`, `periodEnd`)는 `2026-01-01` 형식이다. **지금 코드의 9시간 보정은 옮기지 않는다.** hub 의 접속은 시간대가 UTC 라서 `fetched_at` 이 이미 UTC 로 읽힌다. 보정을 남기면 9시간씩 이르게 나온다.
- 쿼리와 본문의 값이 틀리면 400 `VALIDATION_ERROR` 다. hub 는 4xx 를 모두 `log_events` 에 남기므로 화면은 주소창에서 온 값을 먼저 검사하고, 로그인하지 않았으면 개인 API 를 부르지 않는다.
- 선택 파라미터가 빈 문자열이면(`period=`, `sourceIds=`, `cursor=`) 보내지 않은 것으로 본다. 필수인 값이 비어 있으면 400 이다.
- 주소의 `{id}` 는 `Id<i64>` 로 받는다. 숫자가 아니면 404 가 아니라 400 이다(`src/extract/valid.rs`).
- `lang` 은 `ko`, `ja`, `en`. `vendor` 는 `openai`, `anthropic`, `google`, `naver`, `kakao`. `meta` 는 소스도 화면도 없어 받지 않는다.

| 메서드와 주소 | 쓰는 곳 | 권한 | hub 의 `Cache-Control` | 화면 서버의 캐시 |
| --- | --- | --- | --- | --- |
| `GET /articles` | 홈, 기사, 기업 | 공개 | 기본값 | 60초. `q` 가 있으면 없음 |
| `GET /articles/{id}` | 기사 상세 | 공개 | 기본값 | 600초 |
| `GET /sources` | 기사 목록의 소스 선택 | 공개 | 기본값 | 60초 |
| `GET /summary` | 홈 | 공개 | 기본값 | 60초 |
| `GET /reports` | 리포트, 기업 리포트 | 공개 | 기본값 | 60초 |
| `GET /reports/{id}` | 리포트 상세 | 공개 | 기본값 | 600초 |
| `GET /marks` | 읽음과 북마크 표시 | 로그인 | `private, no-store` | 없음 |
| `GET /bookmarks` | 북마크 화면 | 로그인 | `private, no-store` | 없음 |
| `PUT /articles/{id}/bookmark`, `DELETE` 같은 주소 | 북마크 버튼 | 로그인 | `private, no-store` | 없음 |
| `PUT /reports/{id}/bookmark`, `DELETE` 같은 주소 | 북마크 버튼 | 로그인 | `private, no-store` | 없음 |
| `PUT /articles/{id}/view` | 목록 클릭, 상세 진입 | 로그인 | `private, no-store` | 없음 |
| `GET /sources/status` | 수집이 끊겼는지 확인 | `admin`, `operator` | `private, no-store` | 없음 |
| `POST /ingest`, `POST /ingest/check` | 수집기 | 서명(7절) | 기본값 | 없음 |

- 기본값은 `src/routes/mod.rs` 가 붙이는 `public, max-age=0, must-revalidate` 다. 로그인한 사람의 응답에도 붙으므로 개인 응답에는 위 값을 직접 넣는다.
- 본인의 북마크와 읽음 기록은 역할이 아니라 로그인만 요구한다. 핸들러는 `CurrentUser(user)` 의 `user.id` 만 쓰고 다른 사용자의 id 를 받지 않는다.
- 이전 사용자의 이름과 기록을 주는 API 는 없다. 연결한 기록은 그 계정의 `GET /marks` 와 `GET /bookmarks` 에만 나온다.
- `GET /sources/status` 를 위해 `src/access.rs` 의 `Resource` 에 `Trender` 를 더하고 동작은 `Read` 만 둔다. `Operator` 에 이 자원을 허용한다. `Resource::actions` 의 나머지 분기는 `Write` 와 `Delete` 까지 주므로 `Dashboard` 와 같은 분기에 넣는다.

요청 한도: `GET /articles` 에 검색어가 있을 때만 IP 마다 분당 30회다. `src/rate_limit.rs` 에 `trender_search` 를 더하고 `src/routes/blog/posts.rs` 의 `limit_searches` 처럼 건다.

- 한도는 방문자마다 따로 센다. 화면 서버가 대신 부르는 요청도 같다. 화면 서버는 nginx 를 거치지 않고 hub 를 부르고, 방문자의 주소를 `X-Forwarded-For` 에 넣는다. nginx 를 거친 요청의 이 헤더는 nginx 가 접속한 주소로 다시 쓴다.
- 방문자의 주소는 `q` 가 있는 요청에만 넣고, 그 요청은 화면 서버에서 캐시하지 않는다(`no-store`). Next 의 fetch 캐시는 헤더까지 키로 쓰므로, 캐시하는 요청에 이 헤더를 넣으면 방문자마다 캐시가 따로 생긴다. `q` 가 없는 요청은 이 헤더 없이 60초 캐시한다.
- 브라우저는 다른 도메인이 준 `x-ratelimit-*` 헤더를 읽지 못한다. 화면은 상태 코드 429 만 보고 처리한다.

추가할 오류(`src/error.rs`):

| 코드 | 상태 | 문구 |
| --- | --- | --- |
| `TRENDER_ARTICLE_NOT_FOUND` | 404 | 기사를 찾을 수 없습니다 |
| `TRENDER_REPORT_NOT_FOUND` | 404 | 리포트를 찾을 수 없습니다 |
| `TRENDER_PROVIDER_NOT_FOUND` | 404 | 등록되지 않은 수집 대상입니다 |
| `TRENDER_SIGNATURE_INVALID` | 401 | 수집 요청의 서명이 유효하지 않습니다 |
| `TRENDER_BATCH_TOO_LARGE` | 413 | 수집 배치 크기가 허용 한도를 초과했습니다 |

### GET /articles

| 파라미터 | 값 | 기본 | 뜻 |
| --- | --- | --- | --- |
| `vendor` | `none` 또는 기업 | `none` | `none` 은 기업 소스가 아닌 기사만 |
| `lang` | 언어 | 없음 | 기사의 언어. `vendor=none` 이면 필수다 |
| `sourceIds` | 쉼표로 이은 소스 id, 최대 200개 | 없음 | 하나라도 맞는 기사 |
| `period` | `today`, `3d`, `7d` | 없음 | `sort_at` 기준의 기간 |
| `q` | 100자 이하 | 없음 | 원문 제목이나 번역 제목에 들어 있는 글자 |
| `limit` | 1~50 | 20 | 홈은 7을 보낸다 |
| `cursor` | 앞 응답의 `nextCursor` | 없음 | 다음 페이지 |

조건은 모두 AND 다. 순서는 `sort_at DESC, id DESC` 다.

- `today` 는 한국 날짜로 오늘 0시부터 내일 0시 전까지다. `3d` 와 `7d` 는 지금부터 3일 또는 7일 전 이후다.
- `q` 는 앞뒤 공백을 지우고, 비어 있으면 무시한다. `\`, `%`, `_` 를 이스케이프한다.
- 화면은 이름이 같은 소스를 묶어 `sourceIds` 에 여러 id 를 보낸다.

```json
{
    "success": true,
    "data": {
        "articles": [
            {
                "id": 1234,
                "title": "원문 제목",
                "sourceValue": "https://openai.com/news/rss.xml",
                "vendor": "openai",
                "publishedAt": "2026-12-24T03:00:00.000Z"
            }
        ],
        "nextCursor": "1798081200000_1234"
    }
}
```

- `vendor` 와 `publishedAt` 은 null 일 수 있다. `sourceValue` 는 지금 코드의 `sourceName` 이고 `trender_sources.value` 를 그대로 준다.
- 지금 응답에 있던 `url`, `keywords`, `sortAt` 은 목록 화면이 쓰지 않아 뺐다.
- hub 의 기본은 `page` 와 `limit` 이지만 여기서는 커서를 쓴다. 무한 스크롤 도중 새 기사가 들어오면 page 방식은 같은 기사를 다시 보여 준다.
- 커서는 마지막 기사의 `sort_at` 밀리초와 id 를 `_` 로 이은 값이다. 숫자 두 개로 읽히지 않거나 연도가 1000~9999 를 벗어나면 400 이다. MySQL 의 DATETIME 이 담는 범위다. 화면은 뜻을 해석하지 않고 돌려보낸다.
- `limit + 1` 개를 읽는다. 하나가 더 있으면 버리고 `nextCursor` 를 만든다. 없으면 null 이다.

```sql
SELECT /*+ NO_BNL(s) */ a.id, a.title_original, s.value, s.vendor, a.published_at, a.sort_at
FROM trender_articles AS a
STRAIGHT_JOIN trender_sources AS s ON s.id = a.source_id
WHERE s.vendor IS NULL
  AND a.lang = ?
  AND a.sort_at <= ? AND (a.sort_at < ? OR a.id < ?)
ORDER BY a.sort_at DESC, a.id DESC
LIMIT ?
```

- 커서 조건을 이 모양으로 쓰면 앞부분(`sort_at <= ?`)이 인덱스 범위가 된다.
- `STRAIGHT_JOIN` 은 기사를 먼저 읽게 고정하고, `NO_BNL(s)` 는 소스를 해시 조인으로 붙이지 않게 한다. 둘 다 있어야 한다. 소스 테이블이 작아 `STRAIGHT_JOIN` 만으로는 해시 조인이 선택됐고, 그러면 순서가 깨져 언어 하나의 기사를 모두 읽고 정렬한다.
- 기업을 고른 목록은 `SELECT id FROM trender_sources WHERE vendor = ?` 로 소스 id 를 먼저 찾고, 위 쿼리의 `s.vendor IS NULL` 과 `a.lang = ?` 대신 `a.source_id IN (...)` 으로 거른다(`lang` 을 보냈으면 그 조건은 남긴다). vendor 로 바로 조인하면 소스가 하나여도 그 기업의 기사를 모두 읽고 정렬한다. 찾은 id 가 없으면 빈 목록을 준다.
- 소스를 고른 목록은 위 쿼리에 `a.source_id IN (...)` 을 더한다.

### GET /articles/{id}

없으면 404 `TRENDER_ARTICLE_NOT_FOUND`.

| 필드 | 값 |
| --- | --- |
| `id` | 숫자 |
| `title` | `title_original` |
| `content` | `content_original`. null 가능. 화면이 정화한 뒤에만 그린다(9절) |
| `url` | 원문 주소 |
| `vendor` | null 가능 |
| `publishedAt` | null 가능 |
| `keywords` | 문자열 배열. `trender_article_keywords.id` 순서. 없으면 빈 배열 |

### GET /sources

파라미터는 `lang`(필수) 하나다. 기업 소스가 아니고 그 언어의 기사가 하나라도 있는 소스를 `value` 순서로 모두 준다. `data` 는 `[{ "id": 6, "value": "https://www.aitimes.com/rss/allArticle.xml" }]` 모양이다.

```sql
SELECT s.id, s.value
FROM trender_sources AS s
WHERE s.vendor IS NULL
  AND EXISTS (SELECT 1 FROM trender_articles AS a WHERE a.source_id = s.id AND a.lang = ?)
ORDER BY s.value, s.id
```

### GET /summary

홈의 숫자를 한 번에 준다. 파라미터는 없다. 최근 7일은 발행 시각이 아니라 `fetched_at` 기준이다.

| 필드 | 값 |
| --- | --- |
| `days` | 7. 화면의 "최근 7일" 문구에 쓴다 |
| `lastFetchedAt` | 가장 최근 `fetched_at`. 기사가 없으면 null |
| `vendorCounts` | `[{ "vendor", "count" }]` |

`vendorCounts` 는 기업 이름의 알파벳 순서이고, 기사가 없는 기업은 들어 있지 않다. 화면이 0으로 채운다.

```sql
SELECT MAX(fetched_at) FROM trender_articles;

SELECT s.vendor, COUNT(*) AS article_count
FROM trender_articles AS a
JOIN trender_sources AS s ON s.id = a.source_id
WHERE a.fetched_at >= ? AND s.vendor IS NOT NULL
GROUP BY s.vendor
ORDER BY s.vendor;
```

### GET /reports

| 파라미터 | 값 | 기본 | 뜻 |
| --- | --- | --- | --- |
| `scope` | `general`, `vendor` | `general` | `general` 은 `vendor IS NULL`, `vendor` 는 모든 기업의 리포트 |
| `kind` | `daily`, `weekly` | 없음 | 없으면 섞어서 준다 |
| `lang` | 언어 | 없음 | |
| `page`, `limit` | 1 이상, 1~100 | 1, 20 | 화면은 지금처럼 60을 보낸다 |

순서는 `created_at DESC, id DESC` 다. 응답은 hub 의 목록 형식(`data` 배열과 `pagination`)이고 항목은 `id`, `kind`, `vendor`(null 가능), `title`, `periodStart`, `periodEnd` 다. `created_at` 은 뜻이 섞인 값이라 주지 않는다. 목록을 읽을 때 `markdown` 을 SELECT 하지 않는다.

### GET /reports/{id}

없으면 404 `TRENDER_REPORT_NOT_FOUND`. 목록 항목의 필드에 아래 둘을 더한다.

| 필드 | 값 |
| --- | --- |
| `markdown` | 본문 |
| `citations` | `[{ "number": 1, "articleId": 1234 }]`. 번호 순서 |

화면이 본문의 `[#1]` 을 기사 링크로 바꾼다.

### GET /marks

지금 화면에 있는 기사와 리포트의 표시를 한 번에 물어본다.

| 파라미터 | 값 |
| --- | --- |
| `articleIds` | 쉼표로 이은 기사 id, 최대 100개 |
| `reportIds` | 쉼표로 이은 리포트 id, 최대 100개 |

```json
{
    "success": true,
    "data": {
        "viewedArticleIds": [1234],
        "bookmarkedArticleIds": [],
        "bookmarkedReportIds": []
    }
}
```

물어본 id 중에서 맞는 것만 준다. 없는 id 는 무시한다. 파라미터를 보내지 않은 쪽은 조회하지 않고 빈 배열을 준다.

### GET /bookmarks

북마크한 기사 목록이다. `cursor` 와 `limit`, 응답, 순서가 `GET /articles` 와 같다. 기업 기사도 들어 있다. 지금은 전부를 한 번에 받지만, 여기서는 기사 목록과 같은 무한 스크롤 화면을 쓴다. 북마크한 리포트를 보여 주는 화면은 지금도 없으므로 목록 API 를 두지 않는다.

### 북마크와 읽음의 추가, 삭제

| 요청 | `data` | 동작 |
| --- | --- | --- |
| `PUT /articles/{id}/bookmark` | `{ "bookmarked": true }` | 이미 있으면 그대로 둔다 |
| `DELETE /articles/{id}/bookmark` | `{ "bookmarked": false }` | 없어도 200 |
| `PUT /reports/{id}/bookmark` | `{ "bookmarked": true }` | 위와 같다 |
| `DELETE /reports/{id}/bookmark` | `{ "bookmarked": false }` | 위와 같다 |
| `PUT /articles/{id}/view` | `{ "viewed": true }` | 이미 있으면 그대로 둔다 |

- 본문은 받지 않는다. 같은 요청을 여러 번 보내도 결과가 같다.
- 없는 기사나 리포트면 404 다. `INSERT ... ON DUPLICATE KEY UPDATE` 를 쓰고 FK 오류(sqlx 의 `is_foreign_key_violation`)를 404 로 바꾼다. `INSERT IGNORE` 는 FK 오류도 무시해서 저장하지 않고 성공으로 답한다.

### GET /sources/status

`provider_key` 가 있는 소스를 오래된 순서(받은 적 없는 것이 먼저)로 모두 준다. 항목은 `providerId`, `value`, `vendor`(null 가능), `lastReceivedAt`(null 가능)이다. 끊겼는지는 부르는 쪽이 판단한다. 수집은 한 시간마다 하고 한 번쯤 빠질 수 있으므로 세 시간이 넘으면 의심한다. 수집기가 피드를 읽지 못했거나 보낸 항목이 모두 거절된 소스도 이 시각이 멈춘다.

### 지금 화면의 조회와 새 API

왼쪽은 `apps/trender/entities` 의 함수다. 새 화면에 남는 조회는 이것이 전부다. 홈의 `listTopKeywords` 와 `listReports` 는 칸을 없애므로 옮기지 않는다. 고르지 않은 조건은 주소에서 뺀다.

| 화면 | 지금 조회 | 새 API |
| --- | --- | --- |
| 홈 | `listArticles` 언어마다 7개 | `GET /articles?lang=<언어>&limit=7` 세 번 |
| 홈 | `countVendorArticles`, `getLastFetchedAt` | `GET /summary` |
| 기사 | `loadArticles` | `GET /articles?lang=&sourceIds=&period=&q=&cursor=` |
| 기사 | `listSourceOptions` | `GET /sources?lang=<언어>` |
| 기업 | `loadArticles` | `GET /articles?vendor=&period=&q=&cursor=` |
| 기사 상세 | `getArticle` | `GET /articles/{id}` |
| 리포트 | `listReportsCached` | `GET /reports?kind=<주기>&lang=<언어>&limit=60` |
| 기업 리포트 | `listVendorReports` | `GET /reports?scope=vendor&kind=<주기>&limit=60` |
| 리포트 상세 | `getReport`, `getReportItems` | `GET /reports/{id}` |
| 북마크 | `listFavoriteArticles` | `GET /bookmarks` |
| 모든 목록과 상세 | `listFavoriteIds`, `listViewedArticleIds` | `GET /marks` |
| 북마크 버튼 | `addFavorite`, `removeFavorite` | `PUT`, `DELETE .../bookmark` |
| 목록 클릭, 상세 | `markArticleViewed` | `PUT /articles/{id}/view` |

머리말의 `getSessionUser`, 로그인, 로그아웃은 이미 있는 hub 의 API 로 바꾼다.

- 세션: `GET /api/auth/get-session`
- 로그인: `POST /api/auth/sign-in/social`
- 로그아웃: `POST /api/auth/sign-out`

홈, 기사, 기업, 리포트와 각 상세에 있는 캐시 갱신 버튼(`apps/trender/lib/revalidate.action.ts` 의 `revalidatePageCache`)은 hub API 를 쓰지 않는다. 화면 서버가 자기 캐시를 지우고 hub 를 다시 부른다.

- `/articles`, `/sources`, `/summary` 는 `trender-articles` 태그로 묶는다.
- `/reports` 는 `trender-reports` 태그로 묶는다.
- 상세도 같은 태그에 넣는다.

`/api/auth/*` 는 공통 봉투를 쓰지 않는다(`src/auth/router.rs`).

- `get-session` 은 로그인했으면 `{ "session", "user" }`, 아니면 200 과 `null` 이다. 머리말에는 지금의 `username` 대신 `user.name` 을 쓴다.
- 로그인은 `provider` 에 `github`, `callbackURL` 과 `errorCallbackURL` 에 보던 trender 화면의 전체 주소를 넣는다. 상대 경로를 넣으면 hub 의 주소로 돌아온다. 실패하면 `errorCallbackURL` 에 `error` 쿼리가 붙어 돌아오므로 화면이 실패를 알린다. GitHub 에 다녀온 뒤 보던 화면으로 돌아온다. trender 의 로그인 대화상자는 옮기지 않는다.

쓰는 화면이 없어 옮기지 않는 것: `GET /api/articles`, `listArticles` 의 `vendor=any`, `getLatestDailyReports`, `getDailyVendorReports`. 수집과 생성에만 쓰던 함수는 7절의 webhook 이 대신하거나 없어진다. `GET /api/cron/crawl`, `GET /api/cron/report/{kind}` 와 `apps/trender/workflows` 도 새 앱으로 옮기지 않는다.

## 7. 수집 webhook

수집기가 provider 하나의 결과를 모아 한 번에 보낸다. 새 기사가 없어도 빈 배열로 보낸다. 그래야 글이 뜸한 소스와 멈춘 수집기를 구분할 수 있다. 피드를 읽지 못했으면 빈 배열을 보내지 않는다. 요청이 없어야 끊긴 것으로 드러난다.

### 실행하는 곳

GitHub Actions 의 예약 실행으로 한 시간마다 돌린다.

- 비밀은 저장소의 Actions secret 에 넣는다. 시험 서버와 운영 서버의 값이 다르므로 나누어 넣는다.
- 예약 실행은 늦게 시작하거나 빠질 수 있다. 한 번 빠져도 다음 실행이 같은 피드를 다시 읽으므로 기사가 사라지지는 않는다.
- 예약 실행은 기본 브랜치에 있는 워크플로만 돈다. 이 레포의 기본 브랜치 `main` 은 아직 비어 있다.
- 공개 레포는 60일 동안 활동이 없으면 예약 실행이 꺼진다. 꺼지면 `GET /sources/status` 의 시각이 멈춘다.

### 인증

| 헤더 | 값 |
| --- | --- |
| `X-Trender-Timestamp` | 보내는 시각. UTC 기준 밀리초 정수 |
| `X-Trender-Content-SHA256` | 본문 바이트의 SHA-256. 소문자 16진수 64자 |
| `X-Trender-Signature` | `HMAC-SHA256(비밀, 시각 헤더의 문자열 + "." + 본문 해시 헤더의 문자열)`. 소문자 16진수 64자 |

- 비밀은 환경변수 `TRENDER_WEBHOOK_SECRET` 이다. 보내는 곳이 하나라서 키 테이블을 만들지 않는다. 32바이트 이상의 무작위 값을 쓰고, 다른 비밀(`UPLOAD_SERVER_SECRET`)과 같이 쓰지 않는다. `.env.example` 에 이름을 더한다.
- 시험 서버와 운영 서버는 서로 다른 값을 쓴다. 한쪽에 보낸 요청이 다른 쪽에서 통하면 안 된다. 시험 서버의 비밀 값은 Git 에 넣지 않는 서버의 환경 파일에 둔다(9절).
- 비밀을 바꿀 때는 수집기를 멈추고 양쪽을 함께 바꾼 뒤 다시 켠다.
- 서버 시각과 5분 넘게 차이 나면 거절한다. 과거와 미래 모두 해당한다.
- 서명은 헤더만으로 확인하고, 통과한 요청의 본문만 읽는다. 서명이 틀린 요청에 메모리를 쓰지 않기 위해서다. 본문을 읽은 뒤에는 받은 바이트의 SHA-256 이 헤더와 같은지 보고 나서 JSON 을 읽는다.
- `ValidJson` 은 본문을 스스로 읽으므로 쓸 수 없다. 서명과 본문 해시를 확인하고 바이트를 넘기는 추출기를 새로 만든다. 이 도메인만 쓰므로 `src/routes/metrics.rs` 의 `Agent` 처럼 라우트 파일에 둔다. 본문을 읽고 413 과 400 을 나누는 부분은 `src/extract/valid.rs` 에서 함수로 꺼내 함께 쓴다. HMAC 계산은 `src/blog/upload_token.rs` 의 `Hmac`, `verify_slice` 와 같다.
- 같은 요청이 여러 번 와도 저장 결과가 같아야 한다. 주소가 유일 키라서 기사가 늘지 않으므로 요청 번호를 따로 저장하지 않는다.

서명 확인용 값:

| 항목 | 값 |
| --- | --- |
| 비밀 | `test-secret` |
| 시각 | `1798156800000` |
| 본문 | `{"providerId":"openai","items":[]}` |
| 본문 해시 | `80bc87190a1a600d3c1cd0d909e2a074162cfcd901d6881a4fee9deb003a1887` |
| 서명 | `323c986e56c91ca8dd43d71d1426a178b109ff63d342dc8c466a4d7cf23edb40` |

수집기 쪽 예시:

```ts
const timestamp = String(Date.now())
const body = JSON.stringify({ providerId, items })
const contentHash = createHash('sha256').update(body).digest('hex')
const signature = createHmac('sha256', secret).update(timestamp + '.' + contentHash).digest('hex')
```

### POST /api/trender/ingest

```json
{
    "providerId": "openai",
    "items": [
        {
            "url": "https://example.com/post",
            "titleOriginal": "제목",
            "lang": "en",
            "publishedAt": "2026-12-24T03:00:00Z",
            "contentOriginal": "<p>본문</p>"
        }
    ]
}
```

| 필드 | 규칙 | 어기면 |
| --- | --- | --- |
| `providerId` | 1~64자. 등록된 값 | 요청 전체를 거절 |
| `items` | 배열. 0~50개 | 요청 전체를 거절 |
| `url` | `http://` 나 `https://` 로 시작하는 768자 이하의 주소. 제어 문자가 없어야 한다 | 그 항목만 거절 |
| `titleOriginal` | 1자 이상 | 그 항목만 거절 |
| `lang` | `ko`, `ja`, `en` | 그 항목만 거절 |
| `publishedAt` | 시간대가 있는 RFC 3339 문자열 | 그 항목만 거절 |
| `contentOriginal` | 문자열, UTF-8 로 1MiB 이하 | 그 항목만 거절 |

- `providerId` 는 `trender_sources.provider_key` 에 있어야 한다.
- `url` 과 `titleOriginal` 은 앞뒤 공백을 지운 뒤에 검사한다. 제목이 512자를 넘으면 잘라 저장한다.
- 화면이 `url` 을 링크로 쓰므로 `http` 와 `https` 가 아닌 주소는 받지 않는다. `Url::parse` 만으로는 부족하다. `https:post` 처럼 `//` 가 없는 주소와 중간에 줄바꿈이나 탭이 든 주소도 통과시키는데, 브라우저는 앞의 것을 trender 안의 주소로 연다. 대소문자는 가리지 않는다.
- `publishedAt` 과 `contentOriginal` 은 모르면 null 이거나 생략한다.
- `publishedAt` 은 서버의 지금 시각보다 10분 넘게 앞서면 안 된다. 1000년보다 앞선 값도 거절한다. `0001-01-01` 처럼 값이 없다는 뜻으로 쓰인 날짜이고, 저장하면 목록의 커서가 400 이 된다.
- 다른 필드는 무시한다. 글자 수는 문자 단위로 센다.
- `publishedAt` 에 `src/time.rs` 의 `Timestamp` 를 그대로 쓰면 안 된다. 시간대가 없는 값을 UTC 로 받아들인다. `DateTime::parse_from_rfc3339` 로 읽는다.
- 앞선 발행 시각은 시간대를 잘못 붙인 신호다. 받으면 그 기사가 그 시각까지 모든 목록의 맨 위에 남고, 있는 주소는 고치지 않으므로 다시 보내도 바로잡히지 않는다. 고쳐 저장하지 않고 거절한다. 거절한 주소는 저장되지 않으므로 `/ingest/check` 에 계속 새 주소로 나온다.
- 지금 수집 코드의 `normalizeDate` 는 시간대 표시가 없는 UTC 문자열을 만든다(`apps/trender/lib/crawl/factories.ts`). 수집기를 옮길 때 `Z` 가 붙은 형식으로 바꾸지 않으면 모든 항목이 거절된다.
- 항목은 하나씩 `serde_json::Value` 에서 읽어 검사한다. 배열을 구조체로 한 번에 읽으면 항목 하나의 오류로 전체가 400 이 된다.
- 반쪽만 남은 문자(짝이 없는 서로게이트)가 하나라도 있으면 JSON 을 읽지 못해 요청 전체가 400 이 된다. JavaScript 의 `slice` 가 이모지의 가운데를 자르면 생긴다. 수집기는 보내기 전에 문자열마다 `toWellFormed()` 를 부른다.

처리 순서:

1. 비밀이 설정돼 있는지, 세 헤더의 형식이 맞는지, 시각이 5분 안인지 본다.
2. 헤더로 서명을 확인한다. 틀리면 본문을 읽지 않고 답한다.
3. 본문을 5MiB 까지 읽고 해시를 비교한다. 5MiB 는 hub 의 기본 한도다(`src/routes/mod.rs`).
4. JSON 을 읽고 항목 수와 `providerId` 를 확인한다.
5. 항목을 검사해 통과한 것과 거절한 것으로 나눈다.
6. 통과한 항목이 있거나 `items` 가 비어 있으면, 트랜잭션 하나에서 먼저 `last_received_at` 을 지금으로 고치고 그다음 통과한 항목을 넣는다. 보낸 항목이 모두 거절됐으면 DB 를 바꾸지 않는다. 시각까지 고치면 한 건도 저장하지 못하는 상태가 정상으로 보인다.
7. 거절한 항목이 있으면 `log_events` 에 경고를 남긴다. 응답이 200 이라 `log_capture` 는 기록하지 않는다. `Logs::record_later` 를 쓰고 값은 `service` 가 `b-hub-trender`, `error_code` 가 `TRENDER_ITEMS_REJECTED`, `details` 가 `{ "providerId": "openai", "fields": { "publishedAt": 2 } }` 처럼 `providerId` 와 필드마다 거절한 개수다. 기사 내용은 남기지 않는다.

```sql
UPDATE trender_sources SET last_received_at = ? WHERE id = ?;

INSERT IGNORE INTO trender_articles
    (source_id, url, lang, title_original, content_original, published_at, fetched_at, sort_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?), ...;
```

- UPDATE 를 먼저 한다. 기사를 넣을 때 FK 검사가 소스 행에 공유 잠금을 걸므로, 순서가 반대면 같은 provider 의 요청 두 개가 겹칠 때 서로 기다리다 교착 상태가 된다. 검토 때 50개짜리 요청 두 개를 동시에 넣는 시험을 100번 했더니, INSERT 를 먼저 하면 200개 중 82개가 실패했고 UPDATE 를 먼저 하면 모두 성공했다.
- UPDATE 가 고친 행이 없으면 404 `TRENDER_PROVIDER_NOT_FOUND` 로 답하고 트랜잭션을 취소한다. 4번에서 찾은 소스가 그 사이에 지워진 것이다. `INSERT IGNORE` 는 FK 오류도 무시하므로, 확인하지 않으면 저장하지 못한 기사를 `skipped` 로 센다. UPDATE 가 소스 행을 잠그므로 그 뒤에는 지워지지 않는다.
- 추가한 수는 INSERT 의 `rows_affected` 다. `ON DUPLICATE KEY UPDATE` 로 바꾸면 안 된다. sqlx 는 접속할 때 `CLIENT_FOUND_ROWS` 를 켜므로 바뀌지 않은 행도 1로 세어 숫자가 틀린다.
- `INSERT IGNORE` 는 너무 긴 값을 잘라 넣고 넘어간다. 그래서 길이를 먼저 검사한다.
- 이 트랜잭션은 서버 안에서 한 번에 하나씩 실행한다(`src/trender/mod.rs` 의 `storing`). `zenn-ai` 와 `zenn-llm` 처럼 provider 가 달라도 같은 새 글을 동시에 보내면 교착 상태가 된다. `INSERT IGNORE` 가 중복을 만난 뒤 기본 키의 끝을 잠그기 때문이고, `url` 순서로 정렬해도 막지 못한다. 겹치는 요청 다섯 개를 동시에 보내기를 200번 했더니 정렬만 했을 때는 1,000개 중 77개가 500 이었고, 하나씩 실행하자 모두 성공했다. 서버를 두 대로 늘리면 이 잠금으로는 부족하다.
- 수집기가 응답을 기다리다 연결을 끊어도 저장은 끝까지 한다. 요청과 함께 멈추면 MySQL 이 앞 트랜잭션을 정리하기 전에 잠금이 풀려, 같은 글을 보낸 다른 provider 의 요청이 교착 상태로 500 을 받을 수 있다. `src/background.rs` 의 `complete` 로 실행한다.
- 이미 있는 주소는 건너뛰고 내용을 고치지 않는다. 한 요청 안의 같은 주소도 하나만 들어간다.

응답(200):

```json
{
    "success": true,
    "data": {
        "inserted": 12,
        "skipped": 2,
        "rejected": [{ "index": 3, "field": "publishedAt" }]
    }
}
```

- `inserted + skipped + rejected 의 개수` 는 항상 `items` 의 개수와 같다.
- `index` 는 보낸 배열에서의 위치(0부터)다. `field` 는 위 표의 순서로 검사해 처음 어긴 필드이고, 항목이 객체가 아니면 `item` 이다.
- 일부가 거절돼도 200 이다. 나머지는 저장된다.

실패 응답. 이때는 아무것도 저장하지 않는다.

| 상황 | 상태 | 코드 | 수집기가 할 일 |
| --- | --- | --- | --- |
| 비밀이 설정되지 않음 | 503 | `SERVICE_NOT_CONFIGURED` | 설정 확인 |
| 헤더, 시각, 서명, 본문 해시가 맞지 않음 | 401 | `TRENDER_SIGNATURE_INVALID` | 비밀과 시계 확인 |
| 본문이 5MiB 를 넘음 | 413 | `PAYLOAD_TOO_LARGE` | 나누어 보낸다 |
| 항목이 50개를 넘음 | 413 | `TRENDER_BATCH_TOO_LARGE` | 나누어 보낸다 |
| JSON 이 깨졌거나 `providerId`, `items` 의 형식이 틀림 | 400 | `VALIDATION_ERROR` | 코드 수정 |
| 등록되지 않은 `providerId`. 저장하기 전에 소스가 지워진 때도 같다 | 404 | `TRENDER_PROVIDER_NOT_FOUND` | 소스 등록 |
| DB 오류 | 500 | `INTERNAL_ERROR` | 새 시각으로 다시 서명해 재시도 |

401 의 이유는 응답에 나누어 적지 않는다.

응답을 받지 못했으면 저장됐을 수도 있다. 새 시각으로 다시 서명해 보낸다. 이미 저장된 기사는 `skipped` 로 세어진다.

### POST /api/trender/ingest/check

목록에서 아직 저장하지 않은 주소만 골라낸다. 수집기는 이 답을 보고 새 글의 본문만 내려받는다. 지금 `getExistingUrls` 가 하던 일이다. 인증과 실패 응답은 `/ingest` 와 같고 `last_received_at` 은 고치지 않는다.

- 본문: `{ "urls": ["https://example.com/post"] }`. 1~200개. 앞뒤 공백을 지우고 비교한다. 200개를 넘으면 413 `TRENDER_BATCH_TOO_LARGE` 다.
- 응답의 `data`: `{ "missing": ["https://example.com/post"] }`. 보낸 순서를 지키고 같은 주소는 한 번만 준다.

### 수집기가 계속 맡는 일

hub 는 보낸 것을 저장만 한다. 아래는 지금 코드에 있고 수집기로 옮겨야 한다.

- 발행한 지 14일이 넘은 글을 보내지 않기, provider 마다 한 번에 15개까지(`apps/trender/lib/crawl/pipeline.ts`)
- 시간대가 없는 날짜를 한국어는 서울, 일본어는 도쿄, 영어는 UTC 로 해석하기(`apps/trender/lib/crawl/factories.ts`)
- 본문을 가져오지 못했을 때 피드 요약으로 대신하기, 같은 실행이 겹치지 않게 하기(워크플로의 `concurrency`)
- `contentOriginal` 이 1MiB 를 넘으면 null 로 보내기. 화면은 본문 없이 원문 링크를 보여 준다
- 문자열을 `toWellFormed()` 로 고쳐 보내기. 지금 코드의 `slice(0, 512)` 는 이모지를 반으로 자를 수 있다. 제목은 hub 가 자르므로 수집기에서 자르지 않는다

## 8. 데이터 이전

운영 이전은 Rust hub 가 운영 API 를 맡고 안정된 뒤에 시작한다. 예전 TypeScript 판에는 `/api/trender` 가 없으므로, hub 를 예전 판으로 되돌려야 하면 trender 화면부터 예전 앱으로 되돌리고 예전 수집을 켠다.

원본은 읽기만 한다. 원본 dump 를 hub 와 같은 MySQL 서버의 임시 DB `trender_import` 에 넣고, 거기서 hub 의 테이블로 복사한다. 시험용 DB 에서 처음부터 끝까지 한 번 해 본 뒤 운영에서 한다. 운영 DB 를 바꾸는 일은 사용자 확인을 받고 한다.

시험용 DB 에서 다시 해 볼 때는 `DELETE FROM trender_legacy_users`, `DELETE FROM trender_reports`, `DELETE FROM trender_articles`, `DELETE FROM trender_sources` 를 이 순서로 실행하고 `trender_import` 를 지운 뒤 2단계부터 한다. 나머지 여섯 테이블은 함께 비워진다. FK 때문에 `TRUNCATE` 는 되지 않는다. 운영을 시작하기 전에도 시험 때 만든 `trender_import` 를 지운다. 새 화면을 연 운영 DB 에는 이 방법을 쓰지 않는다. 새로 쌓인 기록이 모두 사라진다.

두 번 실행하거나 중간에 끊겼을 때:

- 3~5단계의 INSERT 는 두 번 실행하면 중복 키 오류로 멈추고 한 행도 바뀌지 않는다. 문장 하나는 전부 들어가거나 하나도 들어가지 않으므로, 끊겼으면 실패한 문장부터 이어서 한다. 3단계의 SQL 을 처음부터 다시 실행하면 `providers` 가 이미 있다는 오류에서 멈춘다.
- 4단계의 시간 보정 UPDATE 와 6단계는 여러 번 실행해도 결과가 같다. id 를 지정해 9시간을 빼는 보정은 실행할 때마다 더 빼므로 한 번만 한다.

MySQL 컨테이너 안에서 실행한 `mysql` 은 접속 문자 집합이 latin1 이라 조회한 한글과 이모지가 `?` 로 보인다. 옮기는 값은 바뀌지 않는다. `--default-character-set=utf8mb4` 를 붙이면 제대로 보인다.

### 시간대

| 원본 컬럼 | 저장된 값 | 옮길 때 |
| --- | --- | --- |
| `articles.published_at` (DATETIME) | UTC | 그대로. 일부 오염된 행만 9시간을 뺀다 |
| `articles.fetched_at`, `reports.created_at` (TIMESTAMP) | 정확한 순간 | 그대로 |
| `sources.last_used_at` (DATETIME) | KST 시각 | 9시간을 뺀다 |
| `reports.period_start`, `period_end` (DATE) | 날짜 | 그대로 |

- TIMESTAMP 는 접속 시간대가 KST 라 KST 로 보일 뿐이다. dump 가 UTC 로 바꿔 담는다.
- 아래 SQL 은 모두 `SET time_zone = '+00:00'` 을 실행한 접속에서 돌린다. 다른 시간대에서 돌리면 `sort_at` 이 틀어진다.
- `mysqldump` 의 `--skip-tz-utc` 를 쓰지 않는다. 기본값이어야 TIMESTAMP 가 UTC 로 담긴다.
- `apps/trender/docs/utils/backfill` 의 `tz-published-fix.ts` 와 `fix-report-created.ts` 를 옮긴 DB 에 실행하지 않는다. 앞의 것은 접속이 KST 라고 가정해 정상 행까지 9시간씩 밀고, 뒤의 것은 모든 리포트의 시각을 덮어쓴다.

### 1단계. 원본 확인

```sql
SELECT @@global.time_zone, @@session.time_zone, @@system_time_zone, TIMEDIFF(NOW(), UTC_TIMESTAMP());
SELECT TABLE_NAME, COLUMN_NAME, COLLATION_NAME FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND COLLATION_NAME IS NOT NULL;
SELECT vendor, COUNT(*) FROM sources GROUP BY vendor;
SELECT vendor, COUNT(*) FROM reports GROUP BY vendor;
SELECT COUNT(DISTINCT source_id) FROM articles;
SELECT MAX(LENGTH(content_original)), SUM(LENGTH(content_original) > 1048576) FROM articles;
SELECT id, url FROM articles WHERE url NOT REGEXP '^https?://';
SELECT COUNT(*) FROM articles WHERE published_at < '1000-01-01';
SELECT report_id, `rank`, COUNT(*) FROM report_items GROUP BY report_id, `rank` HAVING COUNT(*) > 1;
```

| 결과 | 기대 | 다르면 |
| --- | --- | --- |
| 시간 차이 | `09:00:00` | `last_used_at` 에서 뺄 시간을 맞춘다 |
| `meta` 인 행 | 0 | 기업 값에 `meta` 를 더할지 정한다 |
| 기사가 있는 소스 수 | 200 이하 | `sourceIds` 의 상한을 올린다 |
| 1MiB 를 넘는 본문 | 0 | 있어도 옮긴다. 많으면 webhook 의 한도를 올린다 |
| `http` 가 아닌 주소 | 0 | 옮기지 않을 기사를 정한다 |
| 1000년보다 앞선 발행 시각 | 0 | 2단계의 끝에서 NULL 로 바꾼다 |
| 번호가 겹치는 인용 | 0 | 그대로 진행한다 |

- 화면이 기사의 주소를 링크로 쓴다. `http` 나 `https` 가 아닌 주소의 기사를 옮기지 않기로 하면 2단계의 끝에서 뺀다.
- `0001-01-01` 같은 발행 시각은 값이 없다는 뜻이다. 그대로 옮기면 그 기사가 있는 목록은 끝까지 넘길 수 없다. 커서가 400 이 되기 때문이다(6절).
- 번호가 겹치는 인용은 5단계의 SQL 이 지금 화면처럼 나중 것을 쓴다.

### 2단계. 수집을 멈추고 복사

1. 새 수집기를 시험용 DB 로 끝까지 확인한 뒤에 trender 의 매시간 수집을 끄고, 수집이 새로 시작되지 않는 것을 확인한다. 도는 중이면 끝날 때까지 기다린다. 끈 뒤 하루 안에 새 수집기를 켠다. 피드는 대개 최근 10~50개만 보여 주므로, 하루에 30개 가까이 올라오는 `aitimes` 는 이틀이면 빠지는 기사가 생긴다.
2. 원본에서 아래 값을 적어 둔다. 7단계와 8단계에서 비교한다.
3. dump 를 만들고 임시 DB 에 넣는다. 사용자 기록은 나중에 따로 지울 수 있게 다른 파일로 받고, `sessions` 는 담지 않는다. 사용자 이름이 들어 있으므로 저장소와 공개된 곳에 두지 않고, 만든 사람만 읽게 둔다.

```sql
SELECT MAX(id) FROM articles;
SELECT COUNT(*), MIN(UNIX_TIMESTAMP(fetched_at)), MAX(UNIX_TIMESTAMP(fetched_at)), SUM(UNIX_TIMESTAMP(fetched_at)) FROM articles;
SELECT COUNT(*), MIN(UNIX_TIMESTAMP(created_at)), MAX(UNIX_TIMESTAMP(created_at)), SUM(UNIX_TIMESTAMP(created_at)) FROM reports;
```

```bash
umask 077
mysqldump --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF <원본 DB> \
    sources articles keywords_extracted reports report_items > trender.sql
mysqldump --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF <원본 DB> \
    users favorites article_views > trender-users.sql
mysql -e 'CREATE DATABASE trender_import CHARACTER SET utf8mb4'
mysql trender_import < trender.sql
mysql trender_import < trender-users.sql
```

1단계에서 옮기지 않기로 한 기사가 있을 때만 임시 DB 에서 지운다. 인용이 그 기사를 가리키면 FK 때문에 기사가 지워지지 않으므로 인용을 먼저 지운다. 키워드와 읽음 기록은 함께 지워진다. dump 를 다시 넣을 때마다 한 번 더 한다.

```sql
DELETE FROM trender_import.report_items WHERE article_id IN (<기사 id>, ...);
DELETE FROM trender_import.articles WHERE id IN (<기사 id>, ...);
```

1000년보다 앞선 발행 시각이 있으면 이것도 임시 DB 에서 바꾼다. 역시 dump 를 다시 넣을 때마다 한다.

```sql
UPDATE trender_import.articles SET published_at = NULL WHERE published_at < '1000-01-01';
```

### 3단계. 소스

아래부터는 hub 의 DB 를 고른 접속에서 실행한다. 두 DB 의 정렬 규칙이 다를 수 있어 문자열을 비교하는 곳마다 규칙을 적었다.

```sql
SET time_zone = '+00:00';

CREATE TABLE trender_import.providers (
    provider_key varchar(64) NOT NULL PRIMARY KEY,
    kind varchar(20) NOT NULL,
    value varchar(512) NOT NULL,
    vendor varchar(20)
);

INSERT INTO trender_import.providers (provider_key, kind, value, vendor) VALUES
    ('zenn-ai', 'keyword', 'zenn:topic:ai', NULL),
    ('zenn-llm', 'keyword', 'zenn:topic:llm', NULL),
    ('qiita-ai', 'keyword', 'qiita:tag:ai', NULL),
    ('qiita-llm', 'keyword', 'qiita:tag:llm', NULL),
    ('geeknews', 'web', 'https://news.hada.io/rss/news', NULL),
    ('aitimes', 'web', 'https://www.aitimes.com/rss/allArticle.xml', NULL),
    ('yozm', 'web', 'https://yozm.wishket.com/magazine/feed/', NULL),
    ('naver-d2', 'web', 'https://d2.naver.com/d2.atom', 'naver'),
    ('kakaotech', 'web', 'https://tech.kakao.com/feed', 'kakao'),
    ('itmedia', 'web', 'https://rss.itmedia.co.jp/rss/2.0/aiplus.xml', NULL),
    ('publickey', 'web', 'https://www.publickey1.jp/atom.xml', NULL),
    ('hatena-it', 'web', 'https://b.hatena.ne.jp/hotentry/it.rss', NULL),
    ('openai', 'web', 'https://openai.com/news/rss.xml', 'openai'),
    ('anthropic', 'web', 'https://raw.githubusercontent.com/tim-hilde/anthropic-rss/main/docs/rss.xml', 'anthropic'),
    ('huggingface', 'web', 'https://huggingface.co/blog/feed.xml', NULL),
    ('deepmind', 'web', 'https://deepmind.google/blog/rss.xml', 'google'),
    ('google-research', 'web', 'https://research.google/blog/rss/', 'google'),
    ('simon-willison', 'web', 'https://simonwillison.net/atom/everything/', NULL),
    ('raschka', 'web', 'https://magazine.sebastianraschka.com/feed', NULL),
    ('marktechpost', 'web', 'https://www.marktechpost.com/feed/', NULL);

INSERT INTO trender_sources (id, provider_key, value, vendor, last_received_at)
SELECT s.id, p.provider_key, s.value, s.vendor, s.last_used_at - INTERVAL 9 HOUR
FROM trender_import.sources AS s
LEFT JOIN trender_import.providers AS p
    ON p.kind = CONVERT(s.kind USING utf8mb4) COLLATE utf8mb4_0900_ai_ci
    AND p.value = CONVERT(s.value USING utf8mb4) COLLATE utf8mb4_0900_ai_ci
WHERE p.provider_key IS NOT NULL
   OR EXISTS (SELECT 1 FROM trender_import.articles AS a WHERE a.source_id = s.id);

INSERT INTO trender_sources (provider_key, value, vendor)
SELECT p.provider_key, p.value, p.vendor
FROM trender_import.providers AS p
WHERE NOT EXISTS (
    SELECT 1 FROM trender_sources AS s
    WHERE s.provider_key = p.provider_key COLLATE utf8mb4_0900_ai_ci
);
```

- provider 목록은 `apps/trender/entities/source/registry.ts` 와 `providers/` 의 20개다.
- 기사도 없고 등록된 provider 도 아닌 소스는 옮기지 않는다.
- 마지막 문장이 넣은 행이 있으면 이름과 주소를 확인한다. 한 번도 수집하지 못한 provider 면 정상이다. 원본의 주소가 달라 짝이 맞지 않은 것이면 새로 넣은 행을 먼저 지우고, 원본 소스의 행에 그 `provider_key` 와 `vendor` 를 붙이고, `trender_import.providers` 의 `value` 를 원본의 주소로 고친다. 지우지 않으면 유일 키 오류가 난다. 4단계의 시간 보정이 `provider_key` 로 행을 고르므로 그 전에 끝낸다.

### 4단계. 기사와 키워드

기사는 id 10,000개씩 나누어 넣는다. 본문이 커서 한 번에 넣으면 되돌리기 기록이 커진다.

```sql
INSERT INTO trender_articles
    (id, source_id, url, lang, title_original, title_translated_ko, content_original, published_at, fetched_at, sort_at)
SELECT id, source_id, url, lang, title_original, title_translated_ko, content_original, published_at, fetched_at,
       COALESCE(published_at, fetched_at)
FROM trender_import.articles
WHERE id > ? AND id <= ?;

INSERT INTO trender_article_keywords (id, article_id, keyword)
SELECT MIN(id), article_id, ANY_VALUE(keyword)
FROM trender_import.keywords_extracted
GROUP BY article_id, CAST(keyword AS BINARY);
```

발행 시각이 9시간 늦게 저장된 기사가 남아 있을 수 있다. `aitimes` 와 `naver-d2` 의 피드에 시간대가 없었고, 2026-07-01 의 보정은 일부만 골라냈다. 기사는 발행하기 전에 수집할 수 없으므로 수집 시각보다 늦은 발행 시각을 찾는다.

```sql
SELECT s.provider_key, s.value, COUNT(*), MAX(TIMESTAMPDIFF(MINUTE, a.fetched_at, a.published_at)) AS max_minutes
FROM trender_articles AS a
JOIN trender_sources AS s ON s.id = a.source_id
WHERE a.published_at > a.fetched_at + INTERVAL 10 MINUTE
GROUP BY s.id, s.provider_key, s.value;

UPDATE trender_articles AS a
JOIN trender_sources AS s ON s.id = a.source_id
SET a.published_at = a.published_at - INTERVAL 9 HOUR,
    a.sort_at = a.sort_at - INTERVAL 9 HOUR
WHERE s.provider_key IN ('aitimes', 'naver-d2')
  AND a.published_at > a.fetched_at + INTERVAL 10 MINUTE
  AND a.published_at <= a.fetched_at + INTERVAL 550 MINUTE;
```

- 첫 쿼리에 다른 소스가 나오거나 `max_minutes` 가 550을 넘으면 그 행은 고치지 말고 원인을 먼저 본다. 9시간 문제로는 발행 시각이 수집보다 550분(9시간과 오차 10분) 넘게 늦을 수 없다. UPDATE 도 이 범위만 고친다.
- 고친 행은 다시 걸리지 않으므로 두 번 실행해도 된다.
- 발행하고 8시간 50분이 지난 뒤에 수집한 행은 이 방법으로 찾을 수 없다. 소스를 처음 수집할 때 한꺼번에 들어온 지난 글이 여기에 든다. 2026-07-01 의 보정도 수집과의 차이가 6시간 미만인 행만 고쳤다. 아래 쿼리로 행을 뽑아 원문의 발행 시각과 몇 건 비교하고, 9시간 늦은 행이 있으면 id 를 지정해 `published_at` 과 `sort_at` 에서 9시간을 뺀다.

```sql
SELECT a.id, s.provider_key, a.url, a.published_at, a.fetched_at
FROM trender_articles AS a
JOIN trender_sources AS s ON s.id = a.source_id
WHERE s.provider_key IN ('aitimes', 'naver-d2')
  AND a.fetched_at >= '2026-06-22' AND a.fetched_at < '2026-07-03'
  AND a.published_at <= a.fetched_at + INTERVAL 10 MINUTE
ORDER BY s.provider_key, a.published_at;
```

### 5단계. 리포트

```sql
INSERT INTO trender_reports (id, kind, lang, vendor, period_start, period_end, title, markdown, created_at)
SELECT id, kind, lang, vendor, period_start, period_end, title, markdown, created_at
FROM trender_import.reports;

INSERT INTO trender_report_items (report_id, citation_number, article_id)
SELECT i.report_id, i.`rank`, i.article_id
FROM trender_import.report_items AS i
JOIN (SELECT MAX(id) AS id FROM trender_import.report_items GROUP BY report_id, `rank`) AS latest ON latest.id = i.id;
```

### 6단계. 이전 사용자의 기록

북마크와 읽음 기록을 주인과 연결하지 않은 채로 넣는다. 이 단계만으로는 누구의 화면에도 나타나지 않는다. 연결은 9단계에서 한다.

```sql
SELECT COUNT(*) FROM trender_legacy_users WHERE user_id IS NOT NULL;

DELETE FROM trender_legacy_users;

INSERT INTO trender_legacy_users (id, name)
SELECT u.id, u.username
FROM trender_import.users AS u
WHERE EXISTS (SELECT 1 FROM trender_import.favorites AS f WHERE f.user_id = u.id)
   OR EXISTS (SELECT 1 FROM trender_import.article_views AS v WHERE v.user_id = u.id);

INSERT INTO trender_legacy_marks (legacy_user_id, kind, target_id)
SELECT f.user_id, 'article_bookmark', COALESCE(n.id, f.target_id)
FROM trender_import.favorites AS f
LEFT JOIN trender_import.articles AS a ON a.id = f.target_id
LEFT JOIN trender_articles AS n ON n.url = CONVERT(a.url USING utf8mb4) COLLATE utf8mb4_0900_bin
WHERE f.target_type = 'article';

INSERT INTO trender_legacy_marks (legacy_user_id, kind, target_id)
SELECT f.user_id, 'report_bookmark', f.target_id
FROM trender_import.favorites AS f
WHERE f.target_type = 'report';

INSERT INTO trender_legacy_marks (legacy_user_id, kind, target_id)
SELECT v.user_id, 'article_view', COALESCE(n.id, v.article_id)
FROM trender_import.article_views AS v
LEFT JOIN trender_import.articles AS a ON a.id = v.article_id
LEFT JOIN trender_articles AS n ON n.url = CONVERT(a.url USING utf8mb4) COLLATE utf8mb4_0900_bin;
```

- 첫 조회가 0일 때만 이어서 실행한다. 0이 아니면 이미 연결한 사용자가 있는 것이다. 연결 도구로 모두 되돌린 뒤에 한다. 그대로 비우면 되돌릴 때 무엇을 지울지 알 수 없게 된다.
- 비우고 다시 넣으므로 여러 번 실행해도 된다. 결과는 마지막에 받은 dump 와 같다.
- 기록이 없는 이전 사용자는 옮기지 않는다.
- 기사는 url 로 번호를 다시 찾는다. 처음 옮길 때는 번호가 같지만, 되돌린 뒤 다시 전환할 때는 같은 글의 번호가 다를 수 있다(8단계).
- 지워진 대상을 가리키는 북마크도 원본의 번호로 넣는다. 2026-06 에 리포트를 다시 만들면서 id 가 바뀐 적이 있다. 연결할 때는 건너뛰고 개수를 알린다.

### 7단계. 검증

시각은 원본 서버의 값과 먼저 비교한다. 임시 DB 와 hub 의 테이블끼리 비교하면 dump 나 적재에서 시각이 밀렸을 때 양쪽이 똑같이 틀린 채 일치한다. `UNIX_TIMESTAMP` 는 TIMESTAMP 의 순간을 그대로 돌려주므로 접속 시간대의 영향을 받지 않는다.

```sql
SELECT @@session.time_zone;
SELECT COUNT(*), MIN(UNIX_TIMESTAMP(fetched_at)), MAX(UNIX_TIMESTAMP(fetched_at)), SUM(UNIX_TIMESTAMP(fetched_at)) FROM trender_articles;
SELECT COUNT(*), MIN(UNIX_TIMESTAMP(created_at)), MAX(UNIX_TIMESTAMP(created_at)), SUM(UNIX_TIMESTAMP(created_at)) FROM trender_reports;
```

옮긴 행을 비교한다.

```sql
SELECT 'articles' AS name, (SELECT COUNT(*) FROM trender_import.articles) AS old_count, (SELECT COUNT(*) FROM trender_articles) AS new_count
UNION ALL
SELECT 'reports', (SELECT COUNT(*) FROM trender_import.reports), (SELECT COUNT(*) FROM trender_reports)
UNION ALL
SELECT 'report_items', (SELECT COUNT(DISTINCT report_id, `rank`) FROM trender_import.report_items), (SELECT COUNT(*) FROM trender_report_items)
UNION ALL
SELECT 'keywords', (SELECT COUNT(DISTINCT article_id, CAST(keyword AS BINARY)) FROM trender_import.keywords_extracted), (SELECT COUNT(*) FROM trender_article_keywords)
UNION ALL
SELECT 'providers', (SELECT COUNT(*) FROM trender_import.providers), (SELECT COUNT(*) FROM trender_sources WHERE provider_key IS NOT NULL);

SELECT SUM(o.fetched_at <> n.fetched_at) AS fetched_at,
       SUM(NOT (o.published_at <=> n.published_at)) AS published_at,
       SUM(CRC32(COALESCE(o.content_original, '')) <> CRC32(COALESCE(n.content_original, ''))) AS content,
       SUM(CRC32(o.title_original) <> CRC32(n.title_original)) AS title,
       SUM(CRC32(COALESCE(o.title_translated_ko, '')) <> CRC32(COALESCE(n.title_translated_ko, ''))) AS title_translated,
       SUM(CRC32(o.url) <> CRC32(n.url)) AS url
FROM trender_import.articles AS o
JOIN trender_articles AS n ON n.id = o.id;

SELECT COUNT(*) FROM trender_articles WHERE sort_at <> COALESCE(published_at, fetched_at);
SELECT COUNT(*) FROM trender_import.reports AS o JOIN trender_reports AS n ON n.id = o.id
WHERE o.created_at <> n.created_at OR CRC32(o.markdown) <> CRC32(n.markdown);

SELECT 'legacy_users' AS name,
       (SELECT COUNT(*) FROM trender_import.users AS u
        WHERE EXISTS (SELECT 1 FROM trender_import.favorites AS f WHERE f.user_id = u.id)
           OR EXISTS (SELECT 1 FROM trender_import.article_views AS v WHERE v.user_id = u.id)) AS old_count,
       (SELECT COUNT(*) FROM trender_legacy_users) AS new_count
UNION ALL
SELECT 'article_bookmark', (SELECT COUNT(*) FROM trender_import.favorites WHERE target_type = 'article'), (SELECT COUNT(*) FROM trender_legacy_marks WHERE kind = 'article_bookmark')
UNION ALL
SELECT 'report_bookmark', (SELECT COUNT(*) FROM trender_import.favorites WHERE target_type = 'report'), (SELECT COUNT(*) FROM trender_legacy_marks WHERE kind = 'report_bookmark')
UNION ALL
SELECT 'article_view', (SELECT COUNT(*) FROM trender_import.article_views), (SELECT COUNT(*) FROM trender_legacy_marks WHERE kind = 'article_view');

SELECT m.kind, COUNT(*) AS total, SUM(IF(m.kind = 'report_bookmark', r.id, a.id) IS NULL) AS missing_target
FROM trender_legacy_marks AS m
LEFT JOIN trender_articles AS a ON m.kind <> 'report_bookmark' AND a.id = m.target_id
LEFT JOIN trender_reports AS r ON m.kind = 'report_bookmark' AND r.id = m.target_id
GROUP BY m.kind;
```

| 확인할 것 | 기대 |
| --- | --- |
| 접속 시간대 | `+00:00` |
| 기사와 리포트의 개수와 시각 | 2단계에서 적어 둔 값과 같다 |
| `old_count` 와 `new_count` | 모든 줄에서 같다 |
| 기사 비교 | `published_at` 만 4단계에서 고친 행 수와 같고 나머지는 0 |
| `sort_at` 불일치, 리포트 불일치 | 0 |

- 시각의 소수 자리 표시는 다를 수 있다. 1단계에서 빼기로 한 기사가 있으면 2단계의 값을 그 기사 없이 다시 구해 비교한다.
- `missing_target` 은 없어진 대상을 가리키는 기록이다. 연결해도 화면에 나오지 않으므로 사용자에게 수를 알린다.

SQL 이 끝나면 지금 trender 와 새 API 의 결과를 비교한다.

- 화면 순서: 언어별 첫 100개, 기업별 첫 40개의 id 순서가 같다. 4단계에서 고친 기사만 다를 수 있다.
- 조건: 언어별 `GET /sources` 의 id 집합이 지금 화면의 소스 선택지와 같다. 기간 세 가지, 검색어 하나, 소스 하나를 고른 첫 페이지의 id 도 같다.
- 홈: 같은 시각에 비교한 기업별 기사 수와 마지막 수집 시각이 같다.
- 리포트: 주기와 언어마다 첫 60개, 기업 리포트는 주기마다 첫 60개의 id 가 같다. 만든 시각이 같은 리포트끼리는 순서가 다르고, 60번째 경계에서 다른 것이 나올 수 있다. 리포트 3개를 골라 인용 링크가 같은 기사로 가는지 본다.
- 시각: 같은 기사의 `publishedAt` 이 두 화면에서 같은 한국 시각으로 나온다.

확인이 끝나면 수집기를 연결하기 전에 기사 번호를 띄운다. 되돌린 뒤 예전 수집이 다시 돌아도 두 DB 가 같은 번호를 다른 기사에 붙이지 않는다. 번호가 겹치면 전환 뒤에 공유한 `/article/<id>` 주소가 다른 기사를 연다.

```sql
SELECT MAX(id) + 1000000 FROM trender_articles;
ALTER TABLE trender_articles AUTO_INCREMENT = <위에서 나온 값>;
```

다른 테이블의 `AUTO_INCREMENT` 는 맞추지 않는다. id 를 지정해 넣으면 가장 큰 값 다음부터 이어진다.

### 8단계. 전환과 되돌리기

1. hub 에 수집기를 연결해 webhook 으로 기사가 들어오는지 확인한다.
2. 원본의 `MAX(id)` 와 `COUNT(*)` 가 2단계에서 적은 값과 같은지 확인한다. 다르면 예전 수집이 더 돈 것이므로 멈추고 원인을 본다.
3. 화면을 새 앱으로 바꾼다. 이전 사용자의 북마크와 읽음은 9단계에서 연결할 때까지 보이지 않는다.
4. 예전 앱으로 오는 요청이 끊기면 사용자 기록만 다시 dump 해 임시 DB 에 덮어쓰고, 6단계와 7단계의 이전 사용자 비교를 다시 실행한다. 2단계 뒤에 예전 앱에서 누르거나 해제한 것이 이때 모두 반영된다.
5. 9단계대로 이전 사용자를 연결한다. 급하지 않다.
6. 안정된 뒤 사용자 확인을 받고 `trender_import` 와 사용자 기록의 dump 를 지운다. 기사와 리포트의 dump 만 보관한다.

문제가 있어 되돌릴 때:

- 화면을 예전 앱으로 되돌리고 예전 수집을 다시 켠다. hub 의 수신에 문제가 없으면 새 수집기도 그대로 둔다.
- 원본 DB 를 바꾸지 않았으므로 화면은 그대로 동작한다. 다만 수집을 끈 동안 피드에서 밀려난 기사와 hub 에 새로 쌓인 북마크, 읽음 기록은 원본에 없다. 전환 뒤에 공유한 새 기사의 주소는 예전 앱에서 404 가 된다.

다시 전환할 때는 기사, 리포트, 북마크, 읽음 테이블을 비우지 않는다. 비우면 새 화면에서 만든 북마크와 읽음 기록이 사라진다. 예전 수집을 끄고, 2단계의 dump 두 개를 새로 만들어 임시 DB 에 덮어쓴다. `CREATE DATABASE` 줄은 이미 있다는 오류가 나므로 빼고 실행한다. `mysqldump` 가 담은 테이블만 바뀌므로 `providers` 는 남는다. 그다음 원본에만 있는 기사를 더한다.

```sql
SET time_zone = '+00:00';

INSERT INTO trender_articles
    (id, source_id, url, lang, title_original, title_translated_ko, content_original, published_at, fetched_at, sort_at)
SELECT a.id, t.id, a.url, a.lang, a.title_original, a.title_translated_ko, a.content_original, a.published_at, a.fetched_at,
       COALESCE(a.published_at, a.fetched_at)
FROM trender_import.articles AS a
JOIN trender_import.sources AS s ON s.id = a.source_id
JOIN trender_import.providers AS p
    ON p.kind = CONVERT(s.kind USING utf8mb4) COLLATE utf8mb4_0900_ai_ci
    AND p.value = CONVERT(s.value USING utf8mb4) COLLATE utf8mb4_0900_ai_ci
JOIN trender_sources AS t ON t.provider_key = p.provider_key COLLATE utf8mb4_0900_ai_ci
WHERE a.id > <처음 2단계에서 적은 MAX(id)>
  AND NOT EXISTS (
      SELECT 1 FROM trender_articles AS n
      WHERE n.url = CONVERT(a.url USING utf8mb4) COLLATE utf8mb4_0900_bin
  );

SELECT COUNT(*)
FROM trender_import.articles AS a
LEFT JOIN trender_articles AS n ON n.url = CONVERT(a.url USING utf8mb4) COLLATE utf8mb4_0900_bin
WHERE n.id IS NULL;
```

- 개수는 0 이어야 한다(1단계에서 빼기로 한 기사는 제외). 아니면 소스의 짝이 맞지 않는 것이다.
- 두 수집기가 같은 글을 따로 모았으면 번호가 다르다. 그런 글을 예전 앱의 번호로 공유한 주소는 404 가 된다. 이전 사용자의 기록은 6단계가 url 로 번호를 바꾼다.
- 이어서 3번부터 다시 한다. 이미 연결한 이전 사용자가 있으면 6단계를 실행하기 전에 도구로 모두 되돌리고 9단계에서 다시 연결한다. 연결한 뒤 새 화면에서 해제했던 북마크는 이때 다시 나타난다.

### 9단계. 이전 사용자 연결

사용자가 서버에서 연결 도구를 실행하고 질문에 답한다. 8단계 4번의 마지막 이전까지 끝난 뒤에 한다.

```bash
docker exec -it hub /hub trender-link
```

- 배포 이미지에는 셸도 `mysql` 도 없고 실행 파일 `/hub` 하나만 있다(`Dockerfile`). 그래서 SQL 파일이나 스크립트가 아니라 `/hub` 의 하위 명령으로 만든다. `Dockerfile` 과 배포 설정은 바꾸지 않는다.
- 실행 중인 컨테이너의 환경변수를 그대로 쓰므로 DB 주소를 따로 적지 않는다. 서버를 멈추지 않고 실행한다.
- `-it` 없이 실행하면 목록만 보이고 끝난다.

#### 진행 순서

1. 접속한 DB 의 이름과 이전 사용자 목록을 보인다. 사람마다 이름, 기사 북마크, 리포트 북마크, 읽음, 대상 없음의 수와 연결한 계정이 나온다. 연결하지 않은 사람이 먼저 나온다.
2. 번호를 묻는다. 그냥 Enter 를 누르면 끝난다.
3. 연결하지 않은 사람을 고르면 hub 계정의 이름이나 메일의 일부를 묻고 후보를 보인다. 그냥 Enter 를 누르면 목록으로 돌아간다. 메일은 `@` 앞을 두 글자만 보이고 나머지를 `***` 로 가린다. 앞이 두 글자 이하면 모두 가린다. 이름이 같은 계정을 구분할 수 있게 id 의 앞 8자도 보인다. 후보는 10명까지이고, 더 있으면 더 자세히 적으라고 알린다.
4. 후보의 번호를 고르면 누구의 기록을 어느 계정에 연결하는지 다시 보이고 확인을 받는다. `y` 가 아니면 아무것도 바꾸지 않는다.
5. 연결한 뒤 종류마다 더한 수, 이미 있던 수, 대상이 없어 건너뛴 수를 보이고 목록으로 돌아간다.
6. 이미 연결한 사람을 고르면 연결을 되돌릴지 묻는다. 그 계정에 연결한 이전 사용자가 여럿이면 모두 보이고 함께 되돌린다. 그 사이에 다른 곳에서 연결이 바뀌어 보여 준 사람들과 다르면 취소한다. 되돌린 뒤 지운 수를 보인다.

아래의 이름과 수는 지어낸 것이다.

```text
DB: hub_test

이전 사용자 2명
1. sample-a: 기사 북마크 12, 리포트 북마크 3, 읽음 240, 대상 없음 1. 연결 안 됨
2. sample-b: 기사 북마크 1, 리포트 북마크 0, 읽음 8, 대상 없음 0. 연결: 홍길동 ho***@example.test (3f2a91c4)
번호를 입력하세요. 끝내려면 Enter: 1

sample-a 를 연결할 hub 계정의 이름이나 메일 일부. 돌아가려면 Enter: 홍길
1. 홍길동 ho***@example.test (3f2a91c4)
2. 홍길순 ho***@example.org (77b0e1d2)
번호를 입력하세요. 다시 찾으려면 Enter: 1

sample-a 의 기록을 홍길동 ho***@example.test (3f2a91c4) 에 연결합니다. 계속할까요? (y/N): y
연결했습니다.
기사 북마크: 더함 10, 이미 있음 2, 대상 없음 0
리포트 북마크: 더함 2, 이미 있음 0, 대상 없음 1
읽음: 더함 235, 이미 있음 5, 대상 없음 0
```

#### 연결

트랜잭션 하나에서 실행한다. 기사 북마크의 SQL 이고, 나머지 두 종류는 아래 표의 이름만 바꾼다.

```sql
UPDATE trender_legacy_users SET user_id = ? WHERE id = ? AND user_id IS NULL;

UPDATE trender_legacy_marks SET is_added = FALSE WHERE legacy_user_id = ?;

UPDATE trender_legacy_marks AS m
JOIN trender_articles AS target ON target.id = m.target_id
LEFT JOIN trender_article_bookmarks AS own ON own.user_id = ? AND own.article_id = m.target_id
SET m.is_added = TRUE
WHERE m.legacy_user_id = ? AND m.kind = 'article_bookmark' AND own.user_id IS NULL;

INSERT INTO trender_article_bookmarks (user_id, article_id)
SELECT ?, target_id
FROM trender_legacy_marks
WHERE legacy_user_id = ? AND kind = 'article_bookmark' AND is_added;
```

| `kind` | 넣을 테이블 | 대상 컬럼 | 대상 테이블 |
| --- | --- | --- | --- |
| `article_bookmark` | `trender_article_bookmarks` | `article_id` | `trender_articles` |
| `report_bookmark` | `trender_report_bookmarks` | `report_id` | `trender_reports` |
| `article_view` | `trender_article_views` | `article_id` | `trender_articles` |

- 첫 UPDATE 의 `rows_affected` 가 1이 아니면 이미 연결한 사람이다. 바로 취소하고 알린다. 그대로 이어서 실행하면 `is_added` 가 어긋나 나중에 되돌릴 때 원래 있던 북마크까지 지운다. 도구를 두 곳에서 동시에 실행해도 한쪽만 연결된다. hub 계정이 그 사이 지워졌으면 이 문장에서 FK 오류가 나고, 도구는 그 계정이 없다고 알린다.
- 둘째 UPDATE 는 연결했던 hub 계정이 지워져 남은 표시를 지운다.
- INSERT 에 `IGNORE` 를 쓰지 않는다. 넣을 기록은 셋째 UPDATE 가 계정에 없는 것만 골랐으므로 겹치지 않는다. 그래도 겹치면 `is_added` 가 실제와 다르다는 뜻이라, 오류를 내고 모두 취소한다.
- 더한 수는 INSERT 의 `rows_affected`, 대상이 없는 수는 대상 테이블에 없는 기록의 수, 이미 있던 수는 전체에서 둘을 뺀 값이다. 세 종류의 합이 그 사람의 기록 수와 다르면 모르는 `kind` 가 있는 것이므로 취소한다.

#### 되돌리기

연결한 hub 계정을 기준으로 트랜잭션 하나에서 실행한다. DELETE 는 위 표의 세 종류를 모두 한다.

```sql
SELECT id, name FROM trender_legacy_users WHERE user_id = ? FOR UPDATE;

DELETE b
FROM trender_article_bookmarks AS b
JOIN trender_legacy_marks AS m ON m.target_id = b.article_id
JOIN trender_legacy_users AS l ON l.id = m.legacy_user_id
WHERE b.user_id = ? AND l.user_id = ? AND m.kind = 'article_bookmark' AND m.is_added;

UPDATE trender_legacy_marks AS m
JOIN trender_legacy_users AS l ON l.id = m.legacy_user_id
SET m.is_added = FALSE
WHERE l.user_id = ?;

UPDATE trender_legacy_users SET user_id = NULL WHERE user_id = ?;
```

한 사람만 되돌리지 않는 이유: 이전 사용자 두 명이 같은 기사를 북마크했으면 먼저 연결한 쪽만 `is_added` 다. 그쪽만 되돌리면 남은 쪽의 북마크도 사라진다.

#### 경우마다 정한 것

| 경우 | 동작 |
| --- | --- |
| 그 계정에 이미 있는 북마크와 읽음 | 그대로 둔다. 되돌려도 남는다 |
| 지워진 기사나 리포트 | 건너뛰고 수를 알린다. 기록은 `trender_legacy_marks` 에 남는다 |
| 한 사람이 쓰던 이전 이름이 여러 개 | 같은 hub 계정에 차례로 연결한다 |
| 이미 연결한 사람을 다른 계정에 연결 | 되돌린 뒤 다시 연결한다. 한 번에 바꾸는 기능은 두지 않는다 |
| 연결한 뒤 화면에서 해제한 북마크 | 해제한 대로 둔다. 되돌렸다가 다시 연결하면 다시 나타난다 |
| 연결한 뒤 해제했다가 다시 누른 북마크 | 되돌리면 지워진다. 시각을 저장하지 않아 구분할 수 없다 |
| 연결한 hub 계정이 지워짐 | 연결하지 않은 상태로 돌아간다. 다른 계정에 연결할 수 있다 |

도구가 지킬 것:

- 질문을 모두 받은 뒤에 트랜잭션을 연다. 답을 기다리는 동안 행을 잠그지 않는다.
- 실패하면 전부 취소하고, 바뀐 것이 없다고 알린다. 마지막 커밋에서 연결이 끊긴 때만은 결과를 알 수 없으므로 목록에서 확인하라고 알린다.
- 줄이 끝나지 않은 채 입력이 끊기면 빈 답으로 본다. `y` 를 쓰는 도중에 접속이 끊겨도 연결하지 않는다.
- 이름과 메일에 든 제어 문자, 글자 방향을 바꾸는 문자, 줄 구분 문자, 폭이 없는 문자는 빼고 출력한다. hub 계정의 이름은 사용자가 정하므로 터미널을 조작하거나 뒤따르는 메일과 id 를 거꾸로 보이게 하는 글자가 들어 있을 수 있다.
- 이름과 기록을 서버 로그와 Sentry 에 남기지 않는다. 실행한 터미널에만 출력한다.

모두 연결하고 사용자가 화면에서 확인했으면, 확인을 받고 `DELETE FROM trender_legacy_users` 를 실행한다. 연결한 북마크와 읽음은 그대로 남는다. 도구에는 이 기능을 넣지 않는다.

## 9. 확인 목록

### 고칠 파일

- [ ] `database/schema.sql`: 3절의 DDL
- [ ] `database/seed.sql`: 일반 소스와 기업 소스, 언어별 기사, 발행 시각이 없는 기사, 일반 리포트와 기업 리포트, 인용, 두 사용자의 북마크와 읽음, 연결하지 않은 이전 사용자와 지워진 대상을 가리키는 북마크
- [ ] `src/trender/`: 조회, 표시, 수신, 이전 사용자 연결을 나눈 도메인 모듈. `src/state.rs` 에 필드 하나
- [ ] `src/routes/trender/` 와 `src/routes/mod.rs`: `/api/trender` 연결
- [ ] `src/routes/trender/ingest.rs`: 헤더로 서명을 먼저 확인하고, 본문 해시를 비교한 뒤 바이트를 넘기는 추출기
- [ ] `src/extract/valid.rs`: 본문 읽기와 JSON 해석을 추출기 밖에서도 쓸 수 있게 함수로 꺼낸다
- [ ] `src/main.rs`, `src/lib.rs`: `/hub trender-link`. 인자가 없으면 지금처럼 서버를 시작하고, 모르는 인자면 오류로 끝난다
- [ ] `src/error.rs`: 오류 다섯 개
- [ ] `src/access.rs`: `Trender` 자원과 `Operator` 권한, 그 파일의 테스트
- [ ] `src/rate_limit.rs`: `trender_search`
- [ ] `src/config.rs`, `.env.example`: `TRENDER_WEBHOOK_SECRET`. 없어도 서버는 시작한다. 예시 파일에는 이름만 적는다
- [ ] 시험 서버의 `TRENDER_WEBHOOK_SECRET`: 시험 서버의 비밀 값은 Git 에 넣지 않는 서버의 환경 파일에 둔다
    - `deploy/compose.yml` 의 `env_file` 에서 마지막에 읽는 파일에 적는다. 먼저 읽은 파일의 값을 덮어쓴다.
    - `deploy/compose.yml` 의 `environment` 에는 이 이름을 빈 값으로도 적지 않는다. `environment` 가 `env_file` 보다 우선해서 서버 파일의 값이 쓰이지 않는다.
    - 평소에는 줄을 지우지 않고 빈 값으로 두고, 수신을 시험할 때만 시험용 값을 넣는다. 빈 값은 설정하지 않은 것과 같게 다룬다.
    - 시험용 DB 를 다시 만드는 스크립트는 이 파일도 새로 만든다. 그 뒤에는 값을 다시 적는다.
- [ ] `.gitignore`: 비밀 값이 든 환경 파일이 모두 제외 목록에 있다
- [ ] `src/middleware/log_capture.rs`: `service_name` 에 `b-hub-trender`. 빠뜨리면 실패 기록이 `b-hub-api` 로 섞인다
- [ ] `tools/compare`: 이 문서의 주소와 기대 권한을 `permissions` 와 `ownership` 검사에 더한다. 이 도구는 예전 판에서 경로 목록을 읽으므로 새 주소는 따로 적는다. hub 저장소의 `docs/memory/endpoint-permissions.md` 는 그 도구로 다시 만든다

새 의존성은 필요 없다. `hmac`, `sha2`, `hex`, `url`, `chrono-tz` 가 이미 있다.

### 시험하는 방법

- hub 의 `cargo test` 에는 DB 를 쓰는 시험이 없다. DB 와 응답은 `tools/compare` 가 예전 판과 비교해서 본다. 예전 판에는 trender 가 없어 이 방법을 쓸 수 없다.
- 그래서 trender 의 시험은 `cargo test` 안에서 DB 를 쓴다. 시험마다 `DATABASE_URL` 의 서버에 DB 를 새로 만들고, `database/schema.sql` 을 넣고, 라우터를 임의의 포트에 띄워 `reqwest` 로 부른다. CI 의 검사 작업에는 이미 같은 MySQL 이 떠 있다. 새 의존성은 없다.
- DB 가 필요 없는 규칙(커서, 기간, 서명, 항목 검사, 메일 가리기)은 지금처럼 모듈 안의 단위 시험으로 본다.

### 시험할 것

조회:

- [ ] `today` 의 경계. 지금이 `2026-07-01T14:59:59Z` 면 `2026-06-30T15:00Z` 부터 `2026-07-01T15:00Z` 전까지, 1초 뒤에는 하루씩 밀린다
- [ ] 커서로 끝까지 넘겼을 때 빠지거나 겹치는 기사가 없다. `sort_at` 이 같은 기사 여러 개, 마지막 페이지가 정확히 `limit` 개인 경우를 넣는다
- [ ] `limit` 을 보내지 않으면 20개가 나온다
- [ ] 발행 시각이 없는 기사가 수집 시각 자리에 나오고 `publishedAt` 은 null 이다
- [ ] `%` 와 `_` 를 넣은 검색이 글자 그대로 찾는다. 번역 제목으로도 찾는다
- [ ] 잘못된 `lang`, `vendor`, `period`, `sourceIds`, `cursor`, 101자 `q`, `vendor=none` 인데 `lang` 이 없거나 빈 것이 모두 400 이다
- [ ] `period=`, `sourceIds=`, `q=`, `cursor=` 처럼 빈 값은 보내지 않은 것과 결과가 같다
- [ ] 검색 요청은 31번째부터 429 이고, 검색어가 없는 목록은 막히지 않는다
- [ ] `EXPLAIN` 에서 언어별 목록이 `idx_trender_articles_lang_sort` 를 쓰고 `Using filesort` 가 없다. 소스가 하나인 기업의 목록은 `idx_trender_articles_source_sort`, 소스 하나를 고른 목록은 `idx_trender_articles_source_lang_sort` 를 쓰고 역시 정렬이 없다. 운영 크기의 데이터로 본다
- [ ] 리포트 상세의 `citations` 번호가 본문의 번호와 이어진다

개인 기록:

- [ ] 로그인하지 않으면 401. 남의 북마크와 읽음이 보이거나 바뀌지 않는다
- [ ] 같은 추가를 두 번 해도 한 행이고, 없는 것을 지워도 200, 없는 기사와 리포트는 404 다
- [ ] 개인 응답에 `private, no-store` 가 있다
- [ ] 사용자를 지우면 세 테이블의 행도 지워진다
- [ ] `GET /sources/status` 가 `user` 와 `editor` 에게 403, `operator` 와 `admin` 에게 200 이다
- [ ] 연결하지 않은 이전 사용자의 기록이 어떤 사용자의 `GET /marks`, `GET /bookmarks` 에도 나오지 않는다. 공개 API 의 응답에 이전 이름이 없다

수신:

- [ ] 7절의 확인용 값으로 서명이 맞다. 본문 한 글자, 본문 해시, 시각, 비밀을 바꾸면 401 이다
- [ ] 서명이 틀린 요청은 본문을 다 보내기 전에 401 로 끝난다
- [ ] 5분 넘게 지난 시각과 5분 넘게 앞선 시각이 401, 비밀이 없으면 503 이다
- [ ] 같은 요청을 두 번 보내면 두 번째는 `inserted: 0` 이고 모두 `skipped` 다
- [ ] 한 요청 안의 같은 주소, 대소문자만 다른 주소. 앞은 하나만, 뒤는 둘 다 들어간다
- [ ] 거절되는 항목이 섞여도 나머지가 저장되고 세 수의 합이 맞다. 시간대가 없는 `publishedAt`, `javascript:` 주소, `//` 가 없는 `https:` 주소, 줄바꿈이 든 주소, 1MiB 를 넘는 본문을 넣는다
- [ ] 지금보다 9시간 앞선 `publishedAt` 은 `rejected` 에 들어가고 나머지는 저장된다
- [ ] 빈 `items` 로 `last_received_at` 만 바뀐다. 보내지 않은 소스의 시각은 그대로다. 모든 항목이 거절되면 바뀌지 않는다. 거절된 항목이 있으면 `log_events` 에 경고가 남는다
- [ ] 같은 provider 로 서로 다른 배치 두 개를 동시에 보내는 것을 여러 번 되풀이해도 모두 200 이다. 다른 provider 가 같은 글을 섞어 함께 보내도 같다
- [ ] 저장하는 중에 연결을 끊어도 그 기사가 모두 저장되고, 같은 글을 보낸 다른 provider 의 요청은 그 저장이 끝난 뒤에 200 을 받는다
- [ ] 51개는 413, 등록되지 않은 `providerId` 는 404 이고 아무것도 저장되지 않는다. 소스를 찾은 뒤 저장하기 전에 그 소스가 지워져도 같다
- [ ] `+09:00` 으로 보낸 시각이 UTC 로 저장된다

이전 사용자 연결:

- [ ] 연결하면 세 종류의 기록이 그 계정의 `GET /marks` 와 `GET /bookmarks` 에 나온다. 더함, 이미 있음, 대상 없음의 합이 기록 수와 같다
- [ ] 연결하기 전부터 있던 북마크는 되돌린 뒤에도 남고, 연결로 들어온 것만 지워진다. 다른 사용자의 기록은 바뀌지 않는다. 다른 hub 계정에 연결한 이전 사용자가 있어도 같다
- [ ] 지워진 리포트를 가리키는 북마크가 있어도 연결이 끝나고 대상 없음으로 세어진다. 같은 번호의 기사가 있어도 같다
- [ ] 같은 기사를 북마크한 이전 사용자 두 명을 한 계정에 연결했다가 되돌리면 계정이 연결하기 전과 같다. 다시 연결해도 결과가 같다
- [ ] 이미 연결한 사람은 다시 연결되지 않고, 되돌린 뒤 다른 계정에 연결할 수 있다
- [ ] 연결한 hub 계정을 지우면 연결하지 않은 상태로 돌아가고, 다른 계정에 다시 연결할 수 있다
- [ ] 없는 hub 계정에 연결하면 오류가 나고 아무것도 바뀌지 않는다
- [ ] `y` 가 아닌 답, 없는 번호, 빈 답, 입력이 끊긴 경우에 DB 가 바뀌지 않는다
- [ ] 이전 이름, hub 계정의 이름과 메일에 든 제어 문자와 글자 방향을 바꾸는 문자가 출력에 없다
- [ ] 메일이 가려져 나온다. `@` 앞이 한 글자인 메일도 전체가 보이지 않는다
- [ ] 배포 이미지로 만든 컨테이너에서 `docker exec` 로 실행된다. 인자 없이 실행한 서버는 지금과 같다

### 운영에 적용할 때

- [ ] Rust hub 가 운영을 맡았고, 예전 판으로 되돌릴 기간이 끝났다
- [ ] 예전 TypeScript 판의 `db:push` 가 새 테이블을 지우지 않게 했다
- [ ] `user.id` 의 정렬 규칙을 확인했다
- [ ] 시험용 DB 에서 8절을 처음부터 끝까지 해 봤고 걸린 시간을 적었다
- [ ] 운영 DB 를 백업했고 사용자 확인을 받았다
- [ ] 운영과 시험 서버의 `TRENDER_WEBHOOK_SECRET` 이 서로 다르다
- [ ] 7단계의 결과가 모두 기대와 같고, 수집기를 연결하기 전에 기사 번호를 띄웠다
- [ ] 마지막으로 받은 dump 로 6단계를 다시 실행했고, 그 뒤에 이전 사용자를 연결했다. 연결하기 전에 이전 사용자의 이름과 기록이 화면과 API 에 나오지 않는 것을 확인했다
- [ ] 새 수집기를 수집을 멈춘 지 하루 안에 켰고, `GET /sources/status` 에 provider 20개가 모두 최근 시각으로 나온다. 기사 수가 실제로 늘었고 거절된 항목이 없다

### 화면 담당과 맞출 것

- [ ] 기사 목록의 첫 페이지는 화면 서버가, 다음 페이지와 개인 API 는 브라우저가 hub 를 직접 부른다. 브라우저 요청에는 쿠키를 함께 보낸다
- [ ] 주소창의 값을 검사한 뒤 부른다. 기사와 리포트의 id 가 양의 정수가 아니면 hub 를 부르지 않고 404 를 보여 준다. `lang` 이 틀리거나 비면 `ko`, `period` 와 `source` 가 틀리면 조건 없음으로 본다. `q` 는 100자까지만 쓰고 검색창도 100자로 제한한다
- [ ] 조회 실패와 결과 없음을 나누어 보여 준다. 429 는 재시도하지 않고 "검색이 잦습니다. 잠시 뒤 다시 시도해 주세요" 로 알린다. 다음 페이지가 실패하면 자동으로 다시 부르지 않고 다시 시도 버튼을 보여 준다. 지금 목록(`apps/trender/widgets/article/article-list.tsx`)을 그대로 옮기면 실패가 "조건에 맞는 기사가 없습니다" 로 나오고, 화면 끝에 있는 동안 실패한 요청을 되풀이한다
- [ ] `GET /marks` 는 로그인했을 때만 부르고, 로그인 직후 다시 받는다. 목록은 페이지마다 한 번, 100개를 넘으면 나누어 부른다
- [ ] 북마크와 읽음을 바꾸면 화면에 있는 모든 표시를 바로 고치고, 실패하면 되돌리고, 끝나면 표시 조회를 모두 다시 받는다. 상세에서 읽은 기사는 목록으로 돌아왔을 때 읽음으로 보이고, 북마크 화면에서 해제한 기사는 목록에서 바로 사라진다. 지금 동작과 같다
- [ ] `content`, `markdown` 은 `rehype-sanitize` 기본 규칙을 거친 결과만 그리고, 정화한 뒤에 원문 HTML 을 다시 붙이지 않는다. `title`, `keywords`, `sourceValue` 는 글자로만 그린다. hub 로그인을 함께 쓰는 화면이므로 예외를 두지 않는다
- [ ] 정화 시험: `<script>`, `<img onerror>`, `javascript:` 링크, `<svg onload>`, `<iframe>`, `style` 이 든 본문과 HTML 이 든 제목을 넣고 아무것도 실행되지 않는지 본다. 로그인을 켜기 전에 통과해야 한다
- [ ] 인라인 스크립트를 막는 CSP 를 trender 의 모든 페이지에 건다. CSP 는 처음 연 문서의 것이 계속 적용되므로, 상세에만 걸면 목록에서 링크로 들어온 상세에는 적용되지 않는다. Next 도 인라인 스크립트를 쓰므로 요청마다 nonce 를 만들어야 하고, 페이지는 요청마다 렌더링된다. hub 응답의 캐시(6절)는 그대로 쓴다
- [ ] 제목의 문자 참조 가운데 글자로 바꿀 수 없는 것은 원문 그대로 둔다. 제목 하나의 변환 실패가 목록 전체에 영향을 주지 않는다

## 10. 확인하지 못한 것

| 항목 | 상태 |
| --- | --- |
| 3절의 DDL, 8절의 SQL 과 dump 명령 | 합성 데이터로 MySQL 에서 실행했다 |
| 지금 앱과 새 API 의 비교(8절 7단계) | 합성 데이터로 지금 앱의 조회 함수와 새 API 의 결과를 비교했다. 두 화면을 띄워 비교하지는 않았다 |
| 서명 확인용 값 | `openssl` 과 Rust 로 확인했다 |
| 실행 계획 | 합성 데이터로만 봤다 |
| 연결 도구 | 합성 데이터로 시험했고 macOS 의 터미널에서 실행했다. 배포 이미지에서 `docker exec` 로는 실행하지 않았다 |
| 원본 DB 의 시간대가 KST 라는 것 | 문서의 기록으로만 안다 |
| 원본의 행 수, 본문 크기, 정렬 규칙 | 모른다 |
| 9시간 어긋난 기사가 남아 있는지 | 모른다 |
| 이전 사용자의 수 | 한 명으로 예상한다. 원본에서 세지 않았다 |

2026-12-25 에 `mysql:9.7.4` 컨테이너에서 확인한 것:

- 이 문서의 SQL 과 명령을 그대로 뽑아 1단계부터 다시 전환까지 이어서 실행했다. 원본은 `apps/trender/drizzle` 의 SQL 로 만들었고 `entities/db/schema.ts` 로 만든 테이블과 같다. 기사 12,075개, 리포트 383개, 소스 24개, 이전 사용자 5명을 KST 접속으로 넣었다. 원본의 정렬 규칙을 `utf8mb4_unicode_ci`, `utf8mb4_0900_ai_ci`, `utf8mb4_bin` 으로 바꿔 한 번씩 했고 결과가 같았다.
- 7단계의 비교 값이 모두 기대와 같았다. 지금 앱의 조회 함수와 새 API 도 목록, 기간, 검색, 소스, 홈의 숫자, 리포트, 상세에서 결과가 같았다. 순서가 다른 것은 4단계에서 고친 기사와 만든 시각이 같은 리포트뿐이었다.
- 넣어 본 값: 발행 시각이 없는 기사와 0001년인 기사, 9시간 어긋난 기사, 대소문자만 다른 주소(`utf8mb4_bin` 일 때), 이모지로 채운 512자 제목, 2.7MB 본문, `http` 가 아닌 주소, 번호가 겹치는 인용.
- 이때 찾아 고친 것은 세 가지다. 4단계의 UPDATE 에 상한이 없어 수집보다 20시간 늦은 발행 시각까지 고치고 실행할 때마다 9시간을 더 뺐다. 4단계의 마지막 조회가 어긋난 기사 하나를 빠뜨렸다. 0001년인 기사가 있는 목록은 끝에서 400 이 됐다.
- 두 번 실행한 결과는 8절의 머리에 적은 대로다. 네 테이블을 비우고 2단계부터 다시 한 결과도 처음과 같았다. KST 접속에서 4단계를 실행하면 7단계의 `sort_at` 불일치가 0이 아니다.
- 기록이 없는 이전 사용자는 옮겨지지 않고, 지워진 리포트를 가리키는 북마크는 옮겨진 뒤 대상 없음으로 세어졌다. 다시 전환할 때 번호가 다른 같은 글의 북마크는 hub 의 번호로 바뀌었다.
- 연결과 되돌리기: 도구의 결과가 9단계의 SQL 과 같았고, 되돌리면 연결하기 전과 행이 모두 같았다. 두 명을 한 계정에 연결한 경우, 다른 계정에 다시 연결한 경우, 연결한 계정을 지운 뒤 다시 연결한 경우도 같다. 없는 계정에 연결하면 FK 오류로 전부 취소됐다. 도구 두 개로 같은 사람을 연결하면 늦게 답한 쪽이 거절되고 바뀌는 것이 없다.
- `EXPLAIN ANALYZE` 로 언어별 목록과 소스가 하나인 목록이 인덱스 순서대로 읽고 정렬하지 않는 것을 봤다. `NO_BNL` 이 없으면 해시 조인과 정렬이 나왔다.

그 전의 검토에서 기사 20,000개로 확인한 것: 같은 provider 의 동시 요청(7절).

나머지:

- 실행 계획은 운영 크기의 데이터로 다시 본다.
- 원본 DB 의 시간대는 `apps/trender/docs/memory/ops-and-gotchas.md` 의 기록이다. 8절 1단계에서 확인한다.
- 원본에 접속하지 않았다. 행 수, 본문 크기, 정렬 규칙은 8절 1단계에서 확인한다.
- 9시간 어긋난 기사는 코드와 기록에서 추정했다. 8절 4단계의 첫 조회로 확인한다.
