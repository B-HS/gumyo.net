import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import messages from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { SourceDate } = await import('@features/iidx-rank/catalog-source-summary/source-date')

test.each([
    ['날짜만 있는 값', '2026-10-29', '2026.10.29', '2026-10-29'],
    ['일본 시각으로 다음 날인 값', '2026-10-28T15:30:00Z', '2026.10.29', '2026-10-29T00:30:00+09:00'],
])('%s은 날짜로 보인다', (_, value, text, dateTime) => {
    const { container } = render(<SourceDate value={value} />)
    const time = container.querySelector('time')

    expect([time?.textContent, time?.getAttribute('datetime')]).toEqual([text, dateTime])
})

test.each([null, '', '아무 글자', '2026-13-45', 'version 1'])('읽지 못하는 값 %p 은 기록 없음으로 보인다', (value) => {
    const { container } = render(<SourceDate value={value} />)

    expect(container.innerHTML).toBe(messages.checker.noTimestamp)
})
