import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

const css = await Bun.file(join(import.meta.dir, '../../../src/app/sites/trip/trip-print.css')).text()

describe('trip-print.css', () => {
    test('인쇄용 색을 토큰으로 정하고 안쪽 요소의 색을 한꺼번에 덮지 않는다', () => {
        expect(css).not.toContain('.trip-print-surface :where(*)')
        expect(css).toContain('--trip-print-ink: #171717')
        expect(css).toContain('--trip-print-muted: #6b6b6b')
        expect(css).toContain('--trip-print-line: #d6d4cf')
        expect(css).toContain('--sp-muted-foreground: var(--trip-print-muted)')
    })

    test('화면 전환의 투명도를 인쇄에서 되돌린다', () => {
        expect(css).toContain("[data-page-transition='true']")
        expect(css).toContain('opacity: 1 !important')
        expect(css).toContain('visibility: visible !important')
    })

    test('문서와 링크의 규칙은 인쇄 화면에만 걸린다', () => {
        expect(css).toContain(':root:has(.trip-print-surface) body {')
        expect(css).not.toMatch(/^\s*(html|body|a)\b.*\{/m)
    })
})
