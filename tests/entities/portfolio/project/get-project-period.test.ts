import { expect, test } from 'bun:test'
import { getProjectPeriod } from '@entities/portfolio/project/get-project-period'

test.each([
    [{ since: '2024-03', until: '2026-09' }, '2024-03 ~ 2026-09'],
    [{ since: '2022-11', ongoing: true }, '2022-11 ~ 진행중'],
    [{ since: '2026-02' }, '2026-02'],
    [{ until: '2026-09' }, null],
])('%p 의 기간은 %p 다', (period, expected) => {
    expect(getProjectPeriod(period, '진행중')).toBe(expected)
})
