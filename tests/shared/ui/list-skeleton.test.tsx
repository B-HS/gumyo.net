import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { ListSkeleton, type ListSkeletonProps } from '@shared/ui/list-skeleton'

const ROW_SELECTOR = '[data-slot="list-skeleton"] > div > div'

const readRows = (props: Partial<ListSkeletonProps>) => [
    ...render(<ListSkeleton label='불러오는 중' {...props} />).container.querySelectorAll(ROW_SELECTOR),
]

describe('ListSkeleton', () => {
    test('불러오는 중임을 이름과 함께 알리고 정한 수만큼 행을 그린다', () => {
        const rows = readRows({ count: 3 })
        const region = screen.getByRole('status', { name: '불러오는 중' })

        expect(region.getAttribute('aria-busy')).toBe('true')
        expect(rows).toHaveLength(3)
    })

    test.each([
        { props: { variant: 'single' }, heights: ['h-9'] },
        { props: { variant: 'double' }, heights: ['h-14'] },
        { props: { variant: 'user' }, heights: ['h-14'] },
        { props: { variant: 'ledger' }, heights: ['h-14', '@min-[48rem]/ledger:h-9'] },
        { props: { variant: 'ledger', hasExcerptLine: true }, heights: ['h-14'] },
    ] as const)('실제 행과 같은 높이를 쓴다: $props', ({ props, heights }) => {
        const [row] = readRows({ ...props, count: 1 })

        expect([...row.classList].filter((name) => /(?:^|:)h-/.test(name))).toEqual([...heights])
    })

    test('맺음선은 끌 수 있고 행 사이의 선은 남는다', () => {
        const countLines = (props: Partial<ListSkeletonProps>) => {
            const { container } = render(<ListSkeleton label='불러오는 중' count={2} {...props} />)
            const hasLine = (element: Element | null) => element?.classList.contains('border-b') ?? false
            return [hasLine(container.querySelector('[data-slot="list-skeleton"]')), [...container.querySelectorAll(ROW_SELECTOR)].every(hasLine)]
        }

        expect(countLines({})).toEqual([true, true])
        expect(countLines({ hasClosingLine: false })).toEqual([false, true])
    })

    test('오른쪽 자리를 미리 잡는다', () => {
        const countBars = (props: Partial<ListSkeletonProps>) => readRows({ count: 1, ...props })[0].querySelectorAll('[data-slot="skeleton"]').length

        expect(countBars({ variant: 'user', hasTrailing: true })).toBe(countBars({ variant: 'user' }) + 1)
        expect(countBars({ variant: 'ledger', hasTrailing: true })).toBe(countBars({ variant: 'ledger' }) + 1)
    })

    test('글 목록의 뼈대는 실제 행처럼 날짜 칸의 폭을 나누고 끝 칸을 비워 둔다', () => {
        const readLedger = (props: Partial<ListSkeletonProps>) => {
            const [row] = readRows({ variant: 'ledger', count: 1, ...props })
            return {
                hasEndPadding: row.classList.contains('pe-3.5'),
                hasActionCell: row.lastElementChild?.classList.contains('w-10'),
                hasDateTimeColumn: row.querySelector('[data-slot="skeleton"]')?.classList.contains('w-28'),
            }
        }

        expect(readLedger({})).toEqual({ hasEndPadding: true, hasActionCell: false, hasDateTimeColumn: true })
        expect(readLedger({ hasAction: true, hasTime: false })).toEqual({ hasEndPadding: false, hasActionCell: true, hasDateTimeColumn: false })
    })
})
