import { expect, mock, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { createCareerHistoryContent } from '@tests/support/create-japanese-resume'

mock.module('@shared/rirekisyo/ui/paper-font', () => ({ paperFont: { variable: 'paper-font' } }))

const { CvPaper } = await import('@features/rirekisyo/cv-paper/cv-paper')

const TODAY = new Date(2026, 11, 25)

type Content = ReturnType<typeof createCareerHistoryContent>

const renderPaper = (changes: Partial<Content> = {}) => render(<CvPaper content={{ ...createCareerHistoryContent(), ...changes }} today={TODAY} />)

test('오늘의 날짜로 적고 빈 요약은 제목까지 뺀다', () => {
    const { unmount } = renderPaper()
    expect(screen.getByText('2026年12月25日 現在')).toBeTruthy()
    expect(screen.queryByText('職務要約')).toBeNull()
    unmount()

    renderPaper({ summary: '画面を作ってきました' })
    expect(screen.getByText('職務要約')).toBeTruthy()
})

test.each([
    ['2021年4月 ～ 現在', 2],
    ['2021年4月から', 0],
    ['春 ～ 夏 ～ 秋', 0],
])('기간 "%s" 의 줄바꿈은 %i 개다', (period, count) => {
    renderPaper({ overview: [{ title: '株式会社サンプル', period, content: '', tech_stack: '' }] })
    const cell = screen.getByText('株式会社サンプル').closest('tr')?.firstElementChild

    expect(cell?.querySelectorAll('br')).toHaveLength(count)
    expect(cell?.textContent.replaceAll(' ', '')).toBe(period.replaceAll(' ', ''))
})
