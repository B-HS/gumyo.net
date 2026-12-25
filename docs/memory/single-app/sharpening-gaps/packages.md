# 공용 패키지의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 3개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

## `packages/mobile-input/mobile-input.css`

- [x] 1행. 너비 기준 47.99rem 을 직접 적었다. Sharpening 테마는 --breakpoint-md 를 48rem 으로 정한다(@sharpening/core/theme.css). src/shared/styles/mobile-input.css 에 적용했다. 원본은 packages/ 를 지울 때 없어진다.
    - 바꿀 것: `@variant max-md { input, textarea { ... } }` 로 써서 Sharpening 의 md 기준을 따른다.
- [x] 4행. 글자 크기 1rem 을 직접 적었다. 같은 값의 토큰 --sp-text-base(1rem)가 있다. src/shared/styles/mobile-input.css 에 적용했다. 원본은 packages/ 를 지울 때 없어진다.
    - 바꿀 것: `font-size: var(--sp-text-base);`. 규칙 자체는 Sharpening Input 과 Textarea 가 12px(text-xs)이라 필요한 제약이다. 근본 해결은 Sharpening Input, Textarea, .sp-input, .sp-textarea 가 모바일에서 text-base 를 쓰게 하는 것이다.

## `packages/theme-script/theme-script.ts`

- [x] 30행. 테마 버튼을 [data-theme-toggle] 속성과 문서 전체 클릭 이벤트로 처리한다. badge(components/icon-generator.tsx:22)와 luck(ui/layout.tsx:53)은 Sharpening 컴포넌트 대신 sp-btn 클래스를 붙인 button 을 쓴다. 공통 ThemeButton 이 대신한다. 원본은 packages/ 를 지울 때 없어진다.
    - 바꿀 것: @sharpening/core/components/button 의 `variant='ghost' size='bar-icon'` 과 next-themes 로 공용 테마 버튼을 만든다. Sharpening 에는 테마 버튼 컴포넌트가 없다. blog, storage, trip, trender, keyboard-studio 의 테마 버튼 5개도 여기에 합칠 수 있다. blog 와 storage 는 시스템, 라이트, 다크를 순환하고 나머지 셋은 라이트와 다크만 바꾸므로 prop 으로 나눈다.
