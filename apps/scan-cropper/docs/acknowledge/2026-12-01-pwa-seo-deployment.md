# 2026-12-01 PWA·SEO·배포 결정

> 저장소와 브랜치 결정은 2026-12-23 모노레포 이전으로 바뀌었다. 현재 상태는 [docs/PROCESS.md](../PROCESS.md)의 마지막 절에 있다.

## 사용자 결정

- 이번 작업은 workflow B(다중 에이전트 없이 pen 직접 수행)로 진행한다.
- 서비스 도메인은 `https://photo.hyns.dev`로 한다.
- 작성자와 소유자는 `Hyunseok Byun`, 공개 이메일은 `hs@gumyo.net`으로 한다.
- PWA·오프라인, 완전한 SEO, JSON-LD, sitemap, robots를 지원한다.
- Vercel Analytics·Speed Insights·Observability 패키지를 Bun으로 설치하고 Vercel에서 활성화한다.
- GitHub 저장소는 `https://github.com/B-HS/scan-cropper`를 사용한다.
- `dev` 브랜치에 개발 변경을 push하고, `prod` 브랜치를 만들어 프로덕션 메인 브랜치로 사용한다.
- Vercel CLI로 `scan-cropper` GitHub 저장소를 연결하고 배포한다. 도메인 등 나머지 Vercel 설정은 사용자가 직접 처리한다.

## 적용

- metadata·canonical·OG·JSON-LD·sitemap·robots의 기준 URL은 `https://photo.hyns.dev`다.
- `dev`와 `prod` 브랜치를 만들고 `prod`를 GitHub 기본 브랜치로 설정한다.
- Vercel 프로젝트는 GitHub 저장소와 연결하고 `prod`를 프로덕션 브랜치로 설정한다. CLI에서 프로덕션 브랜치를 지정할 수 없으면 사용자가 대시보드에서 설정한다.
- 인증 토큰·키는 문서에 기록하지 않는다.

## 배포 결과

- GitHub `B-HS/scan-cropper`가 `dev`와 `prod`를 가진다. 기본 브랜치는 `prod`다.
- Vercel 프로젝트 `scan-cropper`(b-hs-projects)가 GitHub 저장소에 연결되어 있다.
- 프로덕션 URL은 `https://photo.hyns.dev`다. Vercel이 커스텀 도메인을 프로덕션에 alias했다.
- preview alias `scan-cropper-zeta.vercel.app`는 SSO protection으로 보호되고, `photo.hyns.dev` 커스텀 도메인은 공개된다.
- Vercel에서 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa`, `/sw.js`, `/manifest.webmanifest`, sitemap·robots·OG·icons·스크린샷이 200으로 응답했다. CSP·HSTS·X-Frame-Options가 적용됐고 Analytics/Speed Insights 스크립트도 200이다.
- `@vercel/otel` instrumentation은 `VERCEL=1`에서 등록된다. Observability Plus 유료 설정은 사용자가 필요할 때 켠다.
- Search Console/Naver 인증, Vercel Observability Plus 설정, 실제 iPhone Safari 설치·성능 확인은 사용자가 처리한다.
- 앱 배포 커밋은 `f698bac`, 프로덕션 배포는 `dpl_ERxpxqNvewezkPNHRm8vVSQgqBao`다. 문서 마무리 커밋은 뒤따른다.
