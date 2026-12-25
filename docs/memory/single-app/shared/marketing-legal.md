# 소개 화면과 약관 문서의 공통화

기준일: 2026-12-25. 약관과 개인정보처리방침의 본문 틀, 사이트 소개 화면의 구역을 공통으로 만드는 작업 문서다. 폴더와 파일 이름은 구조 문서의 공통 파일 이름표를 따른다.

원본 경로는 지금 레포의 `apps/` 기준이고, 새 경로는 합친 앱의 `src/` 기준이다. 내용은 코드를 읽어 확인했다. 화면은 띄워 보지 않았으므로 모양은 옮길 때 확인한다.

## 모든 묶음에 적용하는 규칙

- 공통 컴포넌트는 번역 함수를 부르지 않는다. 문구, 링크, 아이콘은 속성으로 받는다. 상태와 훅이 없으므로 `'use client'` 도 쓰지 않는다.
- 글자는 Sharpening 의 `Typography` 로 그린다. 설명 글에는 `text-muted-foreground` 를 함께 준다. `doc` 과 `body` 변형의 기본색은 본문색이다.
- 공통 컴포넌트는 바깥 테두리와 구역 사이의 선을 그리지 않는다. 지금 calendar 는 구역 아래에, storage 는 구역 위에 선을 둔다. 사이트가 `className` 으로 한쪽만 준다.
- 버튼은 `actions` 로 받는다. 링크 컴포넌트는 사이트가 고른다. trip 은 언어가 붙는 링크를 쓴다.
- `className` 은 Sharpening 의 `cn` 으로 합쳐 기본값을 덮을 수 있게 한다.

만드는 때는 처음 쓰는 사이트를 옮기는 단계다. 단계 번호는 구조 문서의 구현 순서를 따른다.

| 단계 | 만드는 것 |
| --- | --- |
| 7단계 | `landing-hero.tsx`, `feature-cell.tsx`, `feature-grid.tsx` |
| 8단계 | `section-heading.tsx`, `landing-cta.tsx` |
| 9단계 | `legal-document.tsx`, `legal-section.tsx`, `legal-list.tsx` |
| 13단계 | gumyo.net 의 정책 화면 |

## 약관과 방침의 본문 틀

새 파일:

- `src/features/legal-document/legal-document.tsx`
- `src/features/legal-document/legal-section.tsx`
- `src/features/legal-document/legal-list.tsx`

원본:

- `apps/iidx-rank/src/features/privacy-document/privacy-section.tsx`
- `apps/iidx-rank/src/features/privacy-document/privacy-list.tsx`
- `apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx` 의 `article` 과 시행일, 소개 문단
- `apps/trip/features/auth/legal-document.tsx`

모양:

- `LegalDocument: FC<PropsWithChildren<{ titleId?: string; effectiveDate: string; intro?: string }>>`
- `LegalSection: FC<PropsWithChildren<{ id: string; title: string }>>`
- `LegalList: FC<{ title?: string; items: readonly { id: string; text: string }[] }>`

만드는 방법:

- `LegalDocument` 는 `article` 하나다. `Typography variant='doc' asChild` 로 감싸고 `grid w-full max-w-3xl min-w-0 gap-8 break-words` 를 준다. 시행일은 `muted`, 소개는 보통 문단이다.
- 제목 `h1` 은 `LegalDocument` 가 그리지 않는다. 사이트가 위에 두고 그 `id` 를 `titleId` 로 넘기면 `article` 의 `aria-labelledby` 가 된다.
- iidx-rank 의 제목은 제목 막대가 그린다. 지금은 `article` 에 이름이 없다. `page-frame.tsx` 와 `LegalDocument` 에 같은 `titleId` 를 넘겨 잇는다.
- `LegalSection` 의 제목은 `Typography variant='h2'`, `LegalList` 의 제목은 `variant='h3'` 다.
- 절을 배열로 받지 않고 자식으로 받는다. iidx-rank 의 절에는 표, 링크, 주석이 들어간다.
- 바깥 여백은 사이트가 준다. iidx-rank 의 `p-3 pb-12`, trip 의 `p-6 md:p-10` 이 여기에 든다.

사이트마다 다른 것:

| 사이트 | 제목 | 본문 | 시행일 문구 |
| --- | --- | --- | --- |
| iidx-rank | 제목 막대 | 절 11개, 목록, 표 | 시행일 |
| trip | 글 위 | 절 제목 없는 문단 6개 | 시행일 |
| gumyo | 글 위 | 절 7개, 목록 | 최종 업데이트 |

- `effectiveDate` 는 이름표까지 붙은 완성된 문장을 받는다. 예: "시행일: 2026년 9월 12일", "최종 업데이트: 2026-03-10".
- trip 은 `LegalSection` 과 `LegalList` 를 쓰지 않고 문단을 자식으로 넘긴다. 제목 없는 절을 만들려고 `title` 을 선택값으로 바꾸지 않는다.
- trip 의 문단은 요소 하나로 묶어 지금의 간격 20px 을 유지한다.
- trip 의 문단 키를 고르는 일과 번역은 `src/widgets/trip/legal/trip-legal-document.tsx` 가 맡는다. `TripLegalDocument: FC<{ kind: LegalDocumentKind }>` 이고 두 라우트에 겹치는 바깥 `div` 도 여기로 옮긴다.

확인할 동작:

- [ ] 공통 코드에 `break-keep` 이 없다. 지금 iidx-rank 의 `article` 에 있는 것은 일본어에도 걸린다. 한국어의 낱말 단위 줄바꿈은 `@sharpening/css/reset` 이 언어별로 준다
- [ ] iidx-rank 와 gumyo 의 한국어 문장이 낱말 중간에서 끊기지 않는다
- [ ] 390px 폭의 일본어 화면에서 trip 약관과 iidx-rank 방침의 긴 문장이 넘치지 않는다. trip 은 reset 을 가져오지 않으므로 `break-words` 를 `LegalDocument` 가 직접 준다
- [ ] trip 과 gumyo 의 `article` 에 제목이 이름으로 이어져 있다. trip 의 제목은 지금 글 안에 있어서 밖으로 옮기면 연결이 끊긴다
- [ ] iidx-rank 의 절마다 `section` 의 `aria-labelledby` 와 `h2` 의 `id` 가 같다. `privacy-scope` 같은 기존 `id` 를 유지한다
- [ ] 목록의 글머리 기호가 회색이고 긴 주소가 줄바꿈된다
- [ ] 소제목이 없는 목록에 빈 `h3` 이 생기지 않는다
- [ ] 화면마다 `h1` 이 있다. iidx-rank 와 trip 은 하나, gumyo 의 정책 화면은 문서마다 하나씩 둘이다

## 소개 화면의 첫 구역

새 파일: `src/features/landing/landing-hero.tsx`

원본:

- `apps/calendar/widgets/home/home-widget.tsx` 의 첫 구역
- `apps/calendar/widgets/about/about-widget.tsx` 의 첫 구역
- `apps/storage/features/landing/hero-section.tsx`
- `apps/trip/app/[locale]/(public)/developers/page.tsx` 의 첫 구역
- `apps/scan-cropper/src/widgets/pwa-guide/pwa-guide.tsx` 의 첫 구역 글

모양: `LandingHero: FC<{ eyebrow?: ReactNode; title: ReactNode; description: string; actions?: ReactNode; className?: string }>`

만드는 방법:

- 바탕은 `section` 이고 `flex flex-col items-center justify-center gap-4 px-6 py-16 text-center` 다.
- 머리말은 `Typography variant='eyebrow'`, 제목은 `variant='display'` 에 `max-w-2xl`, 설명은 `variant='doc'` 에 `max-w-lg` 다. `display` 의 기본 태그는 `h1` 이다.
- 버튼 줄은 `LandingHero` 가 그린다. `mt-2 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap` 이다. `actions` 가 없으면 그리지 않는다.

사이트마다 다른 것:

| 화면 | `className` | 머리말 | 버튼 |
| --- | --- | --- | --- |
| calendar 첫 화면 | `flex-1` | 있음 | 2개 |
| calendar 소개 | `min-h-[60dvh]` | 없음 | 없음 |
| storage | 화면에서 머리글을 뺀 높이 | 있음 | 2개 |
| trip 개발자 안내 | 왼쪽 정렬, `bg-card` | 고정폭 글꼴 | 3개 |
| scan-cropper 설치 안내 | 왼쪽 정렬, `p-0` | 있음 | 1개와 수정일 |

- 두 줄 제목과 강조색은 사이트가 `title` 노드로 정한다. calendar 는 둘째 줄에 `text-signal`, storage 는 `text-muted-foreground` 를 준다.
- 왼쪽 정렬은 `items-start justify-start text-start` 로 덮는다.
- 줄 길이 제한이 다르면 `title` 안의 요소에 준다. scan-cropper 의 `max-w-[18ch]` 가 그렇다.
- storage 의 높이는 `min-h-[calc(100svh-var(--sp-dim-header-height-mobile))]` 와 `md:min-h-[calc(100svh-var(--sp-dim-header-height))]` 다. 공통 머리글의 높이가 이 토큰과 같아야 한다.
- storage 의 문구는 브라우저의 언어 설정에서 온다. 조합은 `'use client'` 인 `src/widgets/storage/landing/storage-landing.tsx` 에서 한다.

확인할 동작:

- [ ] storage 에서 언어를 바꾸면 새로고침 없이 첫 구역의 문구가 바뀐다
- [ ] 640px 보다 좁은 화면에서 storage 의 버튼이 폭을 채운다
- [ ] calendar 첫 화면은 첫 구역이 남는 높이를 채워 바닥글이 화면 아래에 닿는다
- [ ] storage 는 1280px 화면에서 머리글과 첫 구역을 합친 높이가 화면 높이와 같다
- [ ] trip 개발자 안내의 버튼 세 개가 일본어와 영어에서도 넘치지 않고 줄을 바꾼다
- [ ] scan-cropper 설치 안내는 오른쪽의 화면 그림을 유지한다. `LandingHero` 가 `section` 이므로 그림과 함께 감싸는 바깥 요소는 `div` 로 바꾼다
- [ ] 화면마다 `h1` 이 하나다

## 기능 설명 칸과 격자

새 파일:

- `src/features/landing/feature-cell.tsx`
- `src/features/landing/feature-grid.tsx`

원본:

- `apps/calendar/widgets/home/home-widget.tsx` 의 특징 3칸
- `apps/calendar/widgets/about/about-widget.tsx` 의 설명 4칸
- `apps/storage/features/landing/feature-section.tsx` 의 6칸
- `apps/trip/features/intro/intro-features.tsx` 의 6칸
- `apps/trip/features/intro/intro-how-it-works.tsx` 의 3단계
- `apps/trip/app/[locale]/(public)/developers/page.tsx` 의 3칸과 2칸
- `apps/scan-cropper/src/widgets/seo-content/seo-content.tsx` 의 4단계, 설명 3칸, 이유 글
- `apps/scan-cropper/src/widgets/pwa-guide/pwa-guide.tsx` 의 설치 3칸과 안내 2칸

모양:

- `FeatureCell: FC<PropsWithChildren<{ marker?: ReactNode; title: string; description?: string }>>`
- `FeatureGrid: FC<{ items: readonly (ComponentProps<typeof FeatureCell> & { id: string })[]; className: string }>`

만드는 방법:

- `FeatureCell` 은 내용만 그린다. 위에서부터 표식, 제목, 설명, 자식이고 간격은 8px 이다. 제목은 `Typography variant='h3'`, 설명은 `variant='body'` 다.
- `FeatureGrid` 는 `ul` 이고 `grid gap-px bg-border` 다. 칸의 배경 `bg-card` 와 여백 `p-6` 은 `FeatureGrid` 의 `li` 가 갖는다. 이렇게 나눠야 trip 이 자기 `li` 안에 `FeatureCell` 만 넣을 수 있다.
- 열 수는 `className` 으로 받는다. 칸 수가 열 수로 나누어떨어져야 한다. 모자라면 바탕색이 빈 칸으로 보인다.

사이트마다 다른 것:

| 쓰는 곳 | 칸 | 열 | 표식 |
| --- | --- | --- | --- |
| calendar 첫 화면 | 3 | `sm` 부터 3 | 없음 |
| calendar 소개 | 4 | `md` 부터 2 | 없음 |
| storage | 6 | 1, 2, 3, 6 | 아이콘 |
| trip 기능 | 6 | 1, 2, 3 | 아이콘 |
| trip 단계 | 3 | `md` 부터 3 | 번호 |
| trip 개발자 안내 | 3, 2 | `md` 부터 3, 2 | 없음 |
| scan-cropper 단계 | 4 | `sm` 부터 2 | 번호 |
| scan-cropper 설명 | 3 | `lg` 부터 3 | 없음 |
| scan-cropper 설치 | 3, 2 | `lg` 부터 3, 2 | 번호, 없음 |

- trip 의 기능과 단계는 `FeatureGrid` 를 쓰지 않는다. 등장 효과가 있는 `li` 를 trip 이 그리고 그 안에 `FeatureCell` 을 넣는다.
- trip 의 격자 선은 `bg-seam` 이다. trip 의 `docs/acknowledge/0042-sharpening-design-system.md` 가 정한 색이다. 개발자 안내의 `FeatureGrid` 에는 `className` 으로 덮는다.
- storage 의 아이콘은 `lucide-react` 의 `HardDrive`, `Lock`, `Zap`, `Folder`, `Search`, `Smartphone` 으로 바꾼다. `weight='duotone'` 은 지운다.
- trip 단계의 번호는 `Badge variant='secondary'` 에 `w-fit` 을 주고, scan-cropper 의 번호는 지금처럼 고정폭 글꼴의 강조색으로 그린다.
- 설치 안내의 순서 목록과 주석, 개발자 안내의 코드 한 줄은 `FeatureCell` 의 자식으로 넣는다.

확인할 동작:

- [ ] trip 의 기능 칸은 `Reveal as='li'` 로 하나씩 늦게 나타난다
- [ ] trip 의 단계는 순서 목록 `ol` 이다. `StaggerList as='ol'` 과 `StaggerItem as='li'` 를 유지한다
- [ ] trip 의 칸이 나타나기 전에 격자의 바탕색이 큰 덩어리로 보이지 않는다. 보이면 바탕을 `bg-card` 로 두고 칸마다 그림자로 선을 그린다
- [ ] 아이콘에 `aria-hidden` 이 있다
- [ ] 제목 단계가 건너뛰지 않는다. calendar 의 두 화면은 칸 제목이 `h2` 에서 `h3` 이 되므로 격자 앞에 `sr-only` 인 `h2` 를 둔다
- [ ] trip 개발자 안내의 두 격자와 scan-cropper 설치 안내의 아래 2칸 앞에도 `sr-only` 인 `h2` 가 있다. 새 문구는 세 언어에 모두 넣는다
- [ ] 390px, 768px, 1280px, 1920px 에서 빈 칸과 두 겹 선이 없다
- [ ] 어두운 테마에서 trip 의 선이 교차점에서 진해지지 않는다
- [ ] 설치 안내의 카드마다 단계 3개의 `ol` 과 주석이 남아 있다

## 소개 화면의 구역 머리

새 파일: `src/features/landing/section-heading.tsx`

원본:

- `apps/trip/features/intro/intro-section-heading.tsx`
- `apps/storage/features/landing/feature-section.tsx` 의 제목과 설명

모양: `SectionHeading: FC<{ eyebrow?: string; title: string; description: string; className?: string }>`

만드는 방법:

- 머리말은 `Typography variant='eyebrow'`, 제목은 `variant='h2'` 에 `text-balance`, 설명은 `variant='muted'` 에 `max-w-2xl` 이다.
- 등장 효과는 넣지 않는다.
- trip 은 `src/features/trip/intro/intro-section-heading.tsx` 를 남긴다. `Reveal` 안에 `SectionHeading` 을 넣은 얇은 컴포넌트다. 쓰는 곳 다섯 군데는 import 경로만 바뀐다.

사이트마다 다른 것:

- 머리말: trip 만 쓴다.
- 여백과 선: storage 는 `className` 으로 `border-b border-border px-6 py-6` 을 준다.
- trip 의 `className` 은 `SectionHeading` 이 아니라 `Reveal` 에 붙인다.

확인할 동작:

- [ ] trip 의 구역 머리가 화면에 들어올 때 나타난다
- [ ] trip 의 공개 여행과 최신 글 띠에서 구역 머리의 배경이 `bg-background p-6` 이다. 이 값이 빠지면 바탕의 `bg-seam` 이 드러난다
- [ ] 제목이 `h2` 다. `tests/widgets/intro` 의 시험이 "커뮤니티 최신 글" 을 제목 요소로 찾는다
- [ ] `apps/trip/features/community/section-heading.tsx` 와 섞지 않았다. 이름은 같지만 로그인한 첫 화면의 다른 컴포넌트다

## 시작 유도 구역

새 파일: `src/features/landing/landing-cta.tsx`

원본:

- `apps/calendar/widgets/about/about-widget.tsx` 의 마지막 구역
- `apps/storage/features/landing/cta-section.tsx`
- `apps/trip/features/intro/intro-cta.tsx`

모양: `LandingCta: FC<{ title: string; description: string; actions: ReactNode; className?: string }>`

만드는 방법:

- 모양은 storage 를 따른다. 좁은 화면은 세로로 쌓고, `md` 부터 제목이 왼쪽, 버튼이 오른쪽이다.
- 바탕은 `section` 이고 `flex flex-col gap-4 px-6 py-10 md:flex-row md:items-center md:justify-between` 이다.
- 제목과 설명은 `SectionHeading` 으로 그린다.
- 버튼 줄은 `LandingCta` 가 그린다. `flex w-full flex-col gap-2 md:w-auto md:flex-row` 다. 이 줄이 없으면 trip 의 버튼 두 개가 따로 흩어진다.

사이트마다 다른 것:

- 버튼 수: calendar 와 storage 는 1개, trip 은 2개다.
- trip 은 화면 폭의 띠가 아니라 `max-w-7xl` 안의 카드다. 테두리, 배경, 여백은 `Reveal` 이 갖고 그 안에 `LandingCta` 와 안내 문구를 차례로 둔다. `LandingCta` 의 여백은 `className` 으로 없앤다.
- trip 의 안내 문구는 trip 에만 있으므로 속성으로 만들지 않는다.

확인할 동작:

- [ ] 768px 보다 좁은 화면에서 버튼이 폭을 채운다
- [ ] trip 의 버튼 주소에 언어가 붙는다. `/ja` 에서 누르면 `/ja/signup` 과 `/ja/login` 으로 간다
- [ ] trip 의 버튼 두 개가 나란히 붙어 있다
- [ ] trip 의 안내 문구가 카드 안에 있고 카드와 함께 나타난다
- [ ] `section` 이 겹치지 않는다. trip 의 바깥 `section` 은 `div` 로 바꾼다
- [ ] 제목이 `h2` 다

## calendar 소개 화면의 머리글과 바닥글

첫 화면과 `/about` 이 머리글과 바닥글을 똑같이 적고 있다. 한 사이트 안의 중복이라 calendar 폴더에서 합친다.

새 파일:

- `src/app/sites/calendar/(marketing)/layout.tsx`
- `src/widgets/calendar/site-header/site-header.tsx`
- `src/widgets/calendar/start-link/start-link.tsx`
- `src/shared/calendar/constants/marketing.ts`

원본:

- `apps/calendar/widgets/home/home-widget.tsx`
- `apps/calendar/widgets/about/about-widget.tsx`
- `apps/calendar/shared/constant/marketing.ts`
- `apps/calendar/app/(marketing)/page.tsx`
- `apps/calendar/app/(marketing)/about/page.tsx`

모양:

- `SiteHeader: FC` (속성 없음. 공통 `src/shared/ui/site-header.tsx` 를 조립한다)
- `StartLink: FC<ComponentProps<typeof Button>>`

만드는 방법:

- layout 이 머리글, `main`, 바닥글을 그린다. 바닥글은 공통 `src/features/site-footer/site-footer.tsx` 다.
- 두 위젯은 없앤다. 페이지가 `LandingHero`, `FeatureGrid`, `LandingCta` 를 조합한다. 페이지는 서버 컴포넌트다.
- `StartLink` 만 세션을 읽는 클라이언트 컴포넌트다. 로그인했으면 `/calendar`, 아니면 `/login` 으로 보낸다. 세션은 `src/entities/auth/session.query.ts` 로 읽는다.
- 현재 화면 표시는 `src/shared/hooks/use-site-pathname.ts` 의 경로로 정한다.
- 상수의 `desc` 는 `description` 으로 바꾸고 `id` 를 더해 `FeatureGrid` 의 `items` 모양에 맞춘다.
- 사이트 이름 링크는 `Button variant='ghost' size='bar' asChild` 로 그린다.

확인할 동작:

- [ ] `StartLink` 가 머리글, 첫 구역, 시작 유도 구역 세 자리에서 같은 주소로 간다. 지금 `/about` 은 로그인해도 `/login` 으로 간다
- [ ] 로그인하지 않은 방문자의 시작 링크는 모두 `/login` 이다
- [ ] `/about` 의 소개 메뉴에 `aria-current='page'` 가 있고, 현재 화면이 아닌 메뉴는 흐린 색이다
- [ ] 머리글에 `data-sticky-chrome='header'` 가 있다. reset 의 스크롤 여백 규칙이 이 값을 읽는다
- [ ] 머리글이 스크롤할 때 위에 붙어 있고 높이가 768px 미만 40px, 그 이상 44px 이다
- [ ] 사이트 이름 링크를 키보드로 고르면 1px 포커스 선이 보인다
- [ ] `main` 이 `flex flex-1 flex-col` 이다. 이 값이 없으면 첫 구역이 남는 높이를 채우지 못한다
- [ ] `/login` 과 `/calendar` 화면에는 이 머리글과 바닥글이 나오지 않는다
- [ ] 지원 언어를 설명하는 문구가 실제 화면과 맞는다. 화면은 한국어 하나다

## storage 소개 화면의 조합

새 파일: `src/widgets/storage/landing/storage-landing.tsx` (`'use client'`)

원본:

- `apps/storage/app/(main)/page.tsx`
- `apps/storage/features/landing/hero-section.tsx`
- `apps/storage/features/landing/feature-section.tsx`
- `apps/storage/features/landing/cta-section.tsx`

`LandingHero`, `SectionHeading`, `FeatureGrid`, `LandingCta` 를 차례로 놓는다. 바닥글 `apps/storage/features/landing/landing-footer.tsx` 는 공통 바닥글로 바꾼다.

확인할 동작:

- [ ] 맨 위로 버튼이 남아 있다. 지금은 페이지가 `GoToTopRail` 을 직접 둔다
- [ ] 첫 구역의 버튼은 `/storage` 와 `/login`, 마지막 버튼은 `/login` 으로 간다
- [ ] 언어를 바꾸면 바닥글까지 모든 문구가 바뀐다
- [ ] 바닥글이 `main` 밖에 있다
- [ ] 소개 화면의 기능 설명 여섯 개가 실제 기능과 맞는지 확인했다

## iidx-rank 방침의 내용과 표

새 파일:

- `src/widgets/iidx-rank/privacy-policy/privacy-policy.tsx`
- `src/features/iidx-rank/privacy-policy/privacy-table.tsx`
- `src/app/sites/iidx-rank/[locale]/(shell)/privacy/page.tsx`

원본:

- `apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx`
- `apps/iidx-rank/src/features/privacy-document/privacy-table.tsx`
- `apps/iidx-rank/src/app/[locale]/(shell)/privacy/page.tsx`

모양: `PrivacyTable: FC<{ columns: readonly { id: string; label: string; className?: string }[]; rows: readonly { id: string; cells: readonly ReactNode[] }[] }>`

표를 Sharpening 의 `Table` 로 바꾸는 방법:

- `DataTable` 은 쓰지 않는다. 본문 칸이 항상 `td` 라 행 머리글을 만들 수 없다.
- `Table` 에 `table-fixed leading-5` 를 준다. 바깥 테두리 `div` 는 남긴다.
- `TableRow` 에 `hover:bg-transparent` 를 준다. 읽기만 하는 표다.
- 모든 칸에 `px-2 py-1.5 align-top whitespace-normal [overflow-wrap:anywhere]` 를 준다. 열 제목과 행 머리글에는 `h-auto` 도 준다.
- 행 머리글은 `TableHead scope='row'` 다. `text-xs leading-5 tracking-normal text-foreground normal-case` 를 더한다.
- 쿠키와 저장소 이름은 `Typography variant='code'` 로 그린다.

내용을 고치는 방법:

- 호스팅 업체 행은 지우지 않고 새 호스팅 업체로 바꾼다. 사이트로 보내는 요청을 받는 곳은 옮긴 뒤에도 있다. 문구 키 `providers.rows.vercel` 의 이름도 함께 바꾼다.
- 접속 통계를 없애므로 이용 목적의 `statistics` 를 지운다. 수집 항목의 `visit` 은 통계 내용을 빼고, 서버가 접속 기록을 남기면 그 내용으로 고친다.
- 시행일과 이 문구는 도메인을 옮기는 날에 맞춘다.
- 연락처의 이슈 주소 두 개는 `src/shared/ui/external-anchor.tsx` 로 그린다. 메일 주소는 보통 링크다. `Button` 은 글자를 드래그해 복사할 수 없으므로 쓰지 않는다.

확인할 동작:

- [ ] 열 제목에 `scope='col'`, 행 머리글에 `scope='row'` 가 있다
- [ ] 행 머리글이 본문색 12px 이고 쿠키 이름이 대문자로 바뀌지 않는다
- [ ] 390px 폭에서 표가 옆으로 넘치지 않고 긴 저장소 이름이 칸 안에서 줄바꿈된다
- [ ] 열 너비가 지금과 같다. 수집 항목 34%, 저장소 40%와 22%, 업체 22%와 28% 다
- [ ] 표에 적힌 쿠키 이름 5개와 저장 키 이름 4개가 실제로 저장되는 이름과 같다. 이름은 저장하는 코드와 같은 상수에서 읽는다
- [ ] 로그인 쿠키의 `__Secure-` 안내가 남아 있다
- [ ] 연락처 링크를 키보드로 고르면 포커스 표시가 보인다. 3px 링 클래스와 `outline-none` 을 함께 지운다
- [ ] 연락처의 이름과 값이 `dl` 로 묶여 있다
- [ ] 한국어, 일본어, 영어의 문구를 모두 고쳤다
- [ ] 주소가 `/privacy` 이고 로그인하지 않아도 열린다. 크롬 확장 프로그램의 방침 주소로도 쓴다
- [ ] 사이드바 아래와 로그인 대화상자의 링크, sitemap 항목이 남아 있다

## trip 약관의 버전과 시행일

새 파일:

- `src/shared/trip/constants/legal.ts`
- `src/widgets/trip/legal/trip-legal-document.tsx`
- `src/app/sites/trip/[locale]/(public)/terms/page.tsx`
- `src/app/sites/trip/[locale]/(public)/privacy/page.tsx`

원본:

- `apps/trip/shared/constant/legal.ts`
- `apps/trip/features/auth/legal-document.tsx`
- `apps/trip/app/[locale]/(public)/terms/page.tsx`
- `apps/trip/app/[locale]/(public)/privacy/page.tsx`

모양:

- `TERMS_VERSION`, `PRIVACY_VERSION`: 날짜 문자열
- `LEGAL_DOCUMENTS = ['terms', 'privacy'] as const`
- `type LegalDocumentKind = (typeof LEGAL_DOCUMENTS)[number]`

만드는 방법:

- 타입 이름 `LegalDocument` 는 공통 컴포넌트와 같으므로 `LegalDocumentKind` 로 바꾼다. 이 타입을 쓰는 `apps/trip/entities/auth/auth.consent.ts` 도 함께 고친다. `apps/trip/shared/db/schema/auth.ts` 는 `LEGAL_DOCUMENTS` 에서 직접 유도하므로 import 경로만 바뀐다.
- 시행일은 버전 상수에서 만든다. 지금은 세 언어의 `legal.effectiveDate` 에 날짜가 문장으로 적혀 있고 약관과 방침이 그 키를 함께 쓴다.
- 문구를 `시행일: {date}` 처럼 바꾸고, next-intl 의 날짜 형식 함수에 `{ dateStyle: 'long', timeZone: 'UTC' }` 를 넘긴 결과를 넣는다. 날짜만 있는 문자열은 UTC 자정으로 해석된다.
- 제목은 `Typography variant='h1'` 이다.

확인할 동작:

- [ ] 약관에는 `TERMS_VERSION`, 방침에는 `PRIVACY_VERSION` 의 날짜가 나온다
- [ ] 날짜가 지금과 같다. 한국어 "2026년 9월 12일", 일본어 "2026年9月12日", 영어 "September 12, 2026"
- [ ] 옮기면서 버전 값을 바꾸지 않았다. 값이 바뀌면 이전 화면을 띄워 둔 사람의 가입이 거절된다. 약관 내용이 바뀔 때만 올린다
- [ ] 가입 화면이 두 버전을 보내고, 버전이 다르면 `CONSENT_VERSION_MISMATCH` 로 거절된다
- [ ] 가입하면 약관과 방침의 동의가 버전과 함께 저장된다
- [ ] 가입 화면의 `/terms` 와 `/privacy` 링크, sitemap 항목이 남아 있다
- [ ] 가입 절차를 설명하는 소개 문구가 이메일 확인 설정과 맞는다

## gumyo.net 의 정책 화면

새 파일:

- `src/widgets/gumyo/policy/policy.tsx`
- `src/app/sites/gumyo/policy/page.tsx`

원본: hub 저장소의 `src/pages/policy.rs`

모양: `Policy: FC` (속성 없음)

만드는 방법:

- 개인정보처리방침과 서비스 이용약관을 한 화면에 차례로 그린다. 문서마다 `h1` 과 `LegalDocument` 하나, 절은 `LegalSection` 7개씩이다.
- 원본에서 `- ` 로 시작하는 줄은 `LegalList` 의 항목으로, 나머지 줄은 문단으로 옮긴다.
- 절의 `id` 앞에 `privacy-` 와 `terms-` 를 붙여 두 문서가 겹치지 않게 한다.
- 두 문서 사이에는 Sharpening 의 `Separator` 를 둔다.
- 화면 전체의 제목을 따로 만들지 않는다. 만들면 문서 제목과 절 제목의 단계가 모두 밀린다.
- 시안을 따로 만들지 않는다. 문서를 공통 틀로 옮기는 화면이다. 13단계에서 관리 화면과 함께 만든다.

확인할 동작:

- [ ] 주소가 `/policy` 다
- [ ] 두 문서의 문장, 절 번호, 문의처가 원본과 같다
- [ ] "최종 업데이트" 날짜가 문서마다 있고 원본과 같다
- [ ] 브라우저 제목에 두 문서의 이름이 있다
- [ ] 로그인하지 않아도 열리고 검색에서 막지 않는다
- [ ] 언어는 한국어 하나이고 `html` 의 `lang` 이 `ko` 다
- [ ] hub 의 첫 화면에 있던 정책 링크를 대신할 진입점이 있다. `gumyo.net/` 은 비워 두므로 로그인 화면과 사용자 메뉴에 링크를 둔다
- [ ] 다른 페이지 안에 넣어 쓰는 곳이 없다. 공통 보안 헤더가 붙어 프레임 안에서는 열리지 않는다. 넣어 쓰는 곳이 있으면 링크로 바꾼다

## trip 소개 화면에 남는 것

| 원본 | 새 경로 |
| --- | --- |
| `apps/trip/features/intro/intro-hero.tsx` | `src/features/trip/intro/intro-hero.tsx` |
| `apps/trip/features/intro/intro-features.tsx` | `src/features/trip/intro/intro-features.tsx` |
| `apps/trip/features/intro/intro-how-it-works.tsx` | `src/features/trip/intro/intro-how-it-works.tsx` |
| `apps/trip/features/intro/intro-showcase.tsx` | `src/features/trip/intro/intro-showcase.tsx` |
| `apps/trip/features/intro/intro-cta.tsx` | `src/features/trip/intro/intro-cta.tsx` |
| `apps/trip/features/intro/intro-section-heading.tsx` | `src/features/trip/intro/intro-section-heading.tsx` |
| `apps/trip/shared/constant/marketing.ts` | `src/features/trip/intro/intro.constant.ts` |
| `apps/trip/widgets/intro/intro-widget.tsx` | `src/widgets/trip/intro/intro-widget.tsx` |
| `apps/trip/widgets/intro/intro-community-sections.tsx` | `src/widgets/trip/intro/intro-community-sections.tsx` |

상수의 모양:

- `INTRO_FEATURES: readonly { id: string; icon: LucideIcon }[]`
- `INTRO_STEPS: readonly { id: string }[]`
- `INTRO_SHOWCASE_ITEMS: readonly { id: string; time: string; isCompleted: boolean }[]`
- `INTRO_HERO_ROUTES: readonly { from: string; to: string }[]`

만드는 방법:

- 화면은 문구를 번역 파일에서 읽는다. `marketing.ts` 의 한국어 문구, `INTRO_METADATA`, `INTRO_FEATURES_SECTION`, `INTRO_STEPS_SECTION`, 문구용 타입은 쓰이지 않는 사본이므로 지운다.
- 버튼 주소는 경로 상수의 `SIGNUP_PATH`, `LOGIN_PATH`, `HOME_PATH`, `TRIPS_PATH` 를 쓴다. 원본은 `apps/trip/shared/constant/route.ts` 다.
- `NOT_FOUND_COPY` 의 지구본 경로는 없는 주소 화면으로 옮긴다. 지금 쓰는 곳은 `apps/trip/app/[locale]/not-found.tsx` 다.
- 첫 구역의 제목과 설명은 `typographyVariants` 의 클래스를 넘겨 맞춘다. 등장 효과 컴포넌트가 태그를 직접 그려 `Typography` 로 감쌀 수 없다. 지금 제목은 72px 고정이고 Sharpening 의 글자 토큰에 없는 크기다.

확인할 동작:

- [ ] 로그인하지 않은 첫 화면에만 소개가 나온다. 로그인하면 같은 주소에서 커뮤니티 첫 화면이 나온다
- [ ] 지구본의 경로와 스크롤 시차가 그대로다. 앱의 모션 줄이기 설정을 켜면 시차가 없다
- [ ] 예시 구역의 체크 애니메이션과 스크린 리더용 완료 표시가 남아 있다
- [ ] 진행 막대가 스크린 리더에 목표 값을 알린다
- [ ] 공개 여행과 최신 글이 모두 없으면 그 영역을 그리지 않는다
- [ ] 구역의 순서가 첫 구역, 기능, 단계, 예시, 시작 유도, 공개 여행과 최신 글이다

## trip 의 개발자 안내 화면

새 파일: `src/widgets/trip/developers/developers-guide.tsx`. 라우트 `src/app/sites/trip/[locale]/(public)/developers/page.tsx` 에는 메타데이터와 위젯 한 줄만 남긴다.

원본: `apps/trip/app/[locale]/(public)/developers/page.tsx`

모양: `DevelopersGuide: FC` (속성 없음)

만드는 방법:

- 첫 구역은 `LandingHero`, 3칸과 2칸은 `FeatureGrid` 로 바꾼다.
- 코드 한 줄은 `Typography variant='code'` 에 `p-3 text-xs` 를 준다.
- `curl` 예시는 `pre` 를 유지한다. Sharpening 의 `CodeBlock` 은 복사 버튼의 문구가 한국어로 고정돼 있다. 문구 속성이 생기면 바꾼다.
- 바깥의 `main` 은 `div` 로 바꾼다. 공개 화면의 틀이 이미 `main` 을 그린다.

확인할 동작:

- [ ] `main` 이 하나다
- [ ] OpenAPI 문서 링크는 언어가 붙지 않는 보통 링크이고 `/api/v1/openapi.json` 으로 간다
- [ ] 로그인과 토큰 관리 링크에는 언어가 붙는다
- [ ] 토큰 관리 링크가 `/settings/api` 로 간다. 이 화면의 시험이 확인하는 값이다
- [ ] 좁은 화면에서 `curl` 예시만 옆으로 스크롤된다
- [ ] 예시의 토큰은 실제 값이 아닌 자리 표시다

## scan-cropper 의 안내 문서와 설치 안내

| 원본 | 새 경로 |
| --- | --- |
| `apps/scan-cropper/src/widgets/seo-content/seo-content.tsx` | `src/widgets/scan-cropper/seo-content/seo-content.tsx` |
| `apps/scan-cropper/src/widgets/pwa-guide/pwa-guide.tsx` | `src/widgets/scan-cropper/pwa-guide/pwa-guide.tsx` |

만드는 방법:

- `SeoContent` 의 4단계와 설명 3칸은 `FeatureGrid`, 이유 글은 `FeatureCell` 로 바꾼다. 머리 구역, 촬영 요령, 형식, 문의는 직접 그린다.
- `SeoContent` 의 제목은 `Typography variant='display' asChild` 로 `h2` 를 감싼다. `display` 의 기본 태그가 `h1` 이라 그대로 쓰면 화면에 `h1` 이 둘이 된다.
- `PwaGuide` 의 설치 제목은 `Typography variant='micro' asChild` 로 `h2` 를 감싸고 본문색을 준다.
- 버튼 모양의 링크 두 개는 `Button asChild` 로 바꾼다. 머리글의 것은 `variant='outline' size='sm'`, 첫 구역의 것은 `size='lg'` 다.

확인할 동작:

- [ ] `SeoContent` 의 `section` 이 `about-title` 로, 설치 구역이 `install-title` 로 이름을 얻는다
- [ ] 첫 화면은 `h1` 하나와 `SeoContent` 의 `h2` 로 이어진다
- [ ] 작성자와 수정일이 화면에 있고 구조화 데이터의 값과 같다
- [ ] 문의 메일 링크가 두 자리에 모두 있다
- [ ] 설치 안내에서 언어를 바꾸면 그 언어의 `/pwa` 주소로 이동한다. 같은 언어를 고르면 이동하지 않는다
- [ ] 머리글의 열기 링크는 좁은 화면에서 아이콘만 보이고 `aria-label` 이 있다
- [ ] 화면 그림의 대체 문구와 크기 195 x 422 가 그대로다
- [ ] 오프라인에서 설치 안내가 열린다

## 화면에서 달라지는 점

합치면 모양이 바뀌는 곳이다. 구현하기 전에 사용자에게 보여 준다.

| 화면 | 지금 | 바뀐 뒤 |
| --- | --- | --- |
| trip 기능 | 떨어진 카드, 설명 14px | 선 격자, 설명 12px |
| trip 단계 | 세로 목록, 설명 14px | 3열 격자, 설명 12px |
| trip 구역 머리 | 제목 20px, 설명 14px | 제목 16px, 설명 12px |
| trip 구역 머리말 | 11px | 9px, 영문 대문자 |
| trip 첫 구역 제목 | 72px | 24px, `sm` 부터 30px |
| trip 시작 유도 | 왼쪽 정렬, 세로 | 좌우 배치 |
| trip 약관 제목 | 24px | 18px |
| trip 약관 본문 | 소개 16px, 문단 회색 | 모두 14px 본문색 |
| trip 약관 폭 | 42rem | 48rem |
| trip 개발자 제목 | 36px, `sm` 부터 60px | 24px, `sm` 부터 30px |
| calendar 시작 유도 | 가운데 정렬, 제목 18px | 좌우 배치, 제목 16px |
| storage 머리말 | 12px | 9px |
| storage 기능 칸 | 위아래 여백 20px | 24px |
| scan-cropper 단계 | 칸마다 위쪽 선, 11px | 선 격자, 12px |
| scan-cropper 설치 제목 | 32px, `sm` 부터 48px | 24px, `sm` 부터 30px |
| iidx-rank 저장소 이름 | 12px | 11px, 테두리와 배경 |

## 함께 고칠 시험과 점검 도구

- [ ] `apps/trip/tests/widgets/intro/intro-community-sections.test.tsx`: 모의 대상과 import 경로를 새 alias 로 바꾼다
- [ ] `apps/trip/tests/widgets/developer-api/developer-portal-page.test.tsx`: 라우트를 직접 그린다. 위젯을 그리게 바꾼다
- [ ] `apps/trip/tests/entities/auth/auth.consent.test.ts`: 상수의 경로를 바꾼다
- [ ] `apps/trip/tests/features/app-shell/public-frame.test.tsx`: `main` 과 바닥글을 확인하는 시험이다. 공개 화면의 틀을 옮길 때 함께 옮긴다
- [ ] `apps/calendar/docs/utils/sharpening-visual-qa/checks-ai-marketing.mjs`: `main section` 의 순서와 자식 요소로 격자의 칸을 센다. 격자가 `ul` 이 되고 `sr-only` 제목이 생기므로 선택자를 고친다
- [ ] `apps/storage/docs/utils/sharpening-visual-qa/screens.mjs`: 소개 화면을 `main h1` 로 기다린다. 새 화면에서도 맞는지 확인한다

## 합치지 않는 것

- `apps/iidx-rank/src/features/privacy-document/privacy-table.tsx`: 표가 있는 문서가 iidx-rank 하나다. 한 문서에서 세 번 쓰므로 컴포넌트는 남긴다.
- 세 사이트의 약관과 방침 문구: 사이트마다 다루는 데이터와 문의처가 다르다. 본문 틀만 함께 쓴다.
- 약관과 방침의 라우트 파일: 사이트마다 있어야 하고 메타데이터와 위젯 한 줄만 남는다. trip 의 두 라우트를 동적 경로 하나로 묶으면 다른 한 단계 주소까지 받는다.
- `apps/trip/shared/constant/legal.ts` 와 iidx-rank 의 `PRIVACY_EFFECTIVE_DATE`: trip 의 값은 가입 동의의 증빙이고 iidx-rank 의 값은 표시용 날짜다. 묶으면 한쪽의 날짜 변경이 trip 의 가입을 막을 수 있다.
- `apps/trip/features/intro/intro-hero.tsx`: 2열 배치, 지구본, 스크롤 시차가 핵심이라 `LandingHero` 와 구조가 다르다.
- `apps/trip/features/intro/intro-showcase.tsx`: 체크 애니메이션이 있는 예시 화면이고 같은 역할이 다른 사이트에 없다.
- `apps/trip/widgets/intro/intro-widget.tsx`: trip 소개 구역의 순서만 정한다.
- `apps/trip/widgets/intro/intro-community-sections.tsx`: trip 의 DB 를 읽는 서버 컴포넌트다.
- `apps/trip/shared/constant/marketing.ts` 와 `apps/calendar/shared/constant/marketing.ts`: 남는 값이 모두 그 사이트의 것이다.
- `apps/scan-cropper/src/widgets/seo-content/seo-content.tsx`: 검색용 설명문이라 문장과 구성이 이 사이트에만 맞는다. 칸만 공통을 쓴다.
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx` 의 첫 구역: 제목이 2rem 에서 3.8rem 까지 커지는 것이 scan-cropper 의 `docs/memory/edge-design.md` 에 디자인 기준으로 적혀 있다. 배치를 유지하기로 한 사이트이므로 그대로 둔다.
- 같은 파일의 특징 3칸: 카드 배경 없이 위쪽 선과 세로 구분선으로 나누는 것이 같은 문서의 기준이고, 이 선을 바꿨다가 지적받은 기록이 있다. 그대로 옮긴다.
- `apps/storage/features/landing/landing-footer.tsx` 와 calendar 의 바닥글: `src/features/site-footer/site-footer.tsx` 로 합친다. 이 문서가 아니라 사이트 머리글과 바닥글을 다루는 작업에서 한다.
