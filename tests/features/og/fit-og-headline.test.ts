import { describe, expect, test } from 'bun:test'
import { fitOgHeadline } from '@features/og/fit-og-headline'
import { OG_FRAME_LAYOUT } from '@features/og/og-frame-layout.constant'
import { OG_IMAGE_SIZE, OG_IMAGE_VARIANTS, type OgImageVariant } from '@shared/lib/og/og-image-size.constant'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

const FULL_WIDTH_EM = 1
const LINE_WIDTH = OG_IMAGE_SIZE.card.width - OG_THEME.INSET_X * 2
const JAPANESE_TITLE = '複数人で編集する長い旅行日程をひとつの画面で時系列に整理して確認するための、とても長いタイトルのご案内ページ'

const fit = (title: string, excerpt = '', variant: OgImageVariant = 'card') =>
    fitOgHeadline({
        title,
        excerpt,
        layout: OG_FRAME_LAYOUT[variant],
        lineWidth: LINE_WIDTH,
        bodyHeight:
            OG_IMAGE_SIZE[variant].height -
            OG_THEME.TOP_BAND_HEIGHT -
            OG_THEME.FACT_BAND_HEIGHT -
            OG_THEME.LINE_WIDTH * 2 -
            OG_FRAME_LAYOUT[variant].bodyPaddingY * 2,
    })

describe('fitOgHeadline', () => {
    test('짧은 제목은 가장 큰 글자 한 줄이다', () => {
        expect(fit('Trip').title).toEqual({ lines: ['Trip'], fontSize: OG_FRAME_LAYOUT.card.titleFontSizes[0] })
    })

    test.each(OG_IMAGE_VARIANTS)('%s: 띄어쓰기가 없는 일본어 제목도 모든 줄이 칸 안에 들어간다', (variant) => {
        const { lines, fontSize } = fit(JAPANESE_TITLE, '', variant).title
        const widths = lines.map((line) => [...line].length * (FULL_WIDTH_EM + OG_THEME.TITLE_LETTER_SPACING_EM) * fontSize)

        expect(lines.length).toBeGreaterThan(1)
        expect(lines.length).toBeLessThanOrEqual(OG_FRAME_LAYOUT[variant].titleMaxLines)
        expect(widths.filter((width) => width > LINE_WIDTH)).toEqual([])
    })

    test('가장 작은 글자로도 넘치면 줄임표로 자른다', () => {
        const { lines, fontSize } = fit('아주 긴 제목을 가진 글 '.repeat(12)).title

        expect(fontSize).toBe(OG_FRAME_LAYOUT.card.titleFontSizes.at(-1) ?? 0)
        expect(lines.at(-1)?.endsWith('…')).toBe(true)
    })

    test('요약이 비면 줄 수가 0 이다', () => {
        expect(fit('제목', '  ').excerpt).toEqual({ text: '', lineCount: 0, isBreakWord: false })
        expect(fit('제목', '요약').excerpt.lineCount).toBeGreaterThan(0)
    })
})
