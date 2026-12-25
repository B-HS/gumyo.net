import { expect, test } from 'bun:test'
import { getSiteLocales } from '@shared/lib/seo/localized-url'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'

test('화면이 쓰는 언어 목록이 사이트 표와 같다', () => {
    expect(getSiteLocales('portfolio')).toEqual([...PORTFOLIO_LOCALES])
})
