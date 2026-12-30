import { expect, test } from 'bun:test'
import { KOREAN_THEME_LABELS } from '@shared/constants/korean-theme-labels'
import ko from '@shared/messages/common/ko.json'

test('한국어만 쓰는 사이트의 테마 문구는 공통 문구와 같다', () => {
    expect(KOREAN_THEME_LABELS).toEqual({ system: ko.themeSystem, light: ko.themeLight, dark: ko.themeDark, action: ko.themeAction } as never)
})
