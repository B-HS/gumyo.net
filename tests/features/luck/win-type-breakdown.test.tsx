import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { WinTypeBreakdown, type WinTypeCounts } from '@features/luck/win-type-breakdown/win-type-breakdown'

const renderCounts = (counts: WinTypeCounts) => {
    const { container } = render(<WinTypeBreakdown counts={counts} />)
    return {
        container,
        facts: [...container.querySelectorAll('dl > div')].map((row) => [row.querySelector('dt')?.textContent, row.querySelector('dd')?.textContent]),
        bars: [...container.querySelectorAll<HTMLElement>('[aria-hidden=true] > span')].map(({ style }) => style.flexGrow),
    }
}

describe('WinTypeBreakdown', () => {
    test('방법마다 사람 수와 그 비율의 막대를 그린다', () => {
        const { facts, bars } = renderCounts({ automatic: 20, manual: 3, semiAutomatic: 1, total: 24 })

        expect(screen.getByRole('region', { name: '1등이 고른 방법' })).toBeTruthy()
        expect(facts).toEqual([
            ['자동', '20명'],
            ['수동', '3명'],
            ['반자동', '1명'],
            ['합계', '24명'],
        ])
        expect(bars).toEqual(['20', '3', '1'])
    })

    test('0명이거나 모르는 방법은 막대 없이 흐린 0명으로 적는다', () => {
        const { facts, bars } = renderCounts({ automatic: 5, manual: 0, semiAutomatic: null, total: 5 })

        expect(facts.map(([, people]) => people)).toEqual(['5명', '0명', '0명', '5명'])
        expect(bars).toEqual(['5'])
        expect(screen.getAllByText('0명').every((people) => people.classList.contains('text-muted-foreground'))).toBe(true)
    })

    test('방법을 모두 모르면 구역을 그리지 않는다', () => {
        const { container } = renderCounts({ automatic: null, manual: null, semiAutomatic: null, total: 5 })

        expect(container.childElementCount).toBe(0)
    })
})
