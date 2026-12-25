import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import messages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { WaitingInviteNotice } = await import('@features/trip/trip-list/waiting-invite-notice')

const TEXT = messages.trips.waitingInvite

test('메일을 보낼 수 있으면 확인하러 가는 링크를 보인다', () => {
    render(<WaitingInviteNotice canVerify />)

    expect(screen.getByText(TEXT.verify)).toBeTruthy()
    expect(screen.getByRole('link', { name: TEXT.action }).getAttribute('href')).toBe('/verify-email')
})

test('메일을 보낼 수 없으면 링크 없이 사정만 알린다', () => {
    render(<WaitingInviteNotice canVerify={false} />)

    expect(screen.getByText(TEXT.unavailable)).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
})
