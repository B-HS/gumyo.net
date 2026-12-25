import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { QuotaBar } from '@features/quota-bar/quota-bar'

test.each([
    { used: 0, total: 0, percent: '0%', tone: undefined },
    { used: 79, total: 100, percent: '79%', tone: undefined },
    { used: 80, total: 100, percent: '80%', tone: 'bg-warning' },
    { used: 95, total: 100, percent: '95%', tone: 'bg-destructive' },
    { used: 120, total: 100, percent: '100%', tone: 'bg-destructive' },
])('$used / $total 바이트는 $percent 이고 단계에 맞는 색이다', ({ used, total, percent, tone }) => {
    render(<QuotaBar used={used} total={total} label='저장 용량' />)
    const bar = screen.getByRole('progressbar', { name: '저장 용량' })

    expect(screen.getByText(percent)).toBeDefined()
    expect(bar.className.match(/bg-(?:warning|destructive)/)?.[0]).toBe(tone)
    expect(document.getElementById(bar.getAttribute('aria-describedby') ?? '')?.textContent).toBe(`${used} B / ${total} B`)
})
