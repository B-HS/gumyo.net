import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { IMPORT_UNMATCHED_LIMIT } from '@shared/iidx-rank/constants/eamusement'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { EamusementUnmatchedList } = await import('@features/iidx-rank/eamusement-unmatched-list/eamusement-unmatched-list')

test('일치하지 않은 곡이 없으면 버튼 없이 안내만 보인다', () => {
    render(<EamusementUnmatchedList unmatched={[]} />)

    expect(screen.getByText(ko.settings.eamusementUnmatchedEmpty)).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
})

test('접힌 채로 시작하고 누르면 상한까지의 곡과 난이도를 모두 보인다', () => {
    const unmatched = Array.from({ length: IMPORT_UNMATCHED_LIMIT }, (_, index) => ({ title: `곡 ${index}`, difficulty: 'L' as const }))
    render(<EamusementUnmatchedList unmatched={unmatched} />)
    const trigger = screen.getByRole('button', { name: '일치하지 않은 곡 200개' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('list')).toBeNull()

    fireEvent.click(trigger)

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(IMPORT_UNMATCHED_LIMIT)
    expect(rows[0]?.textContent).toBe('[L] 곡 0LEGGENDARIA')

    fireEvent.click(trigger)
    expect(screen.queryByRole('list')).toBeNull()
})
