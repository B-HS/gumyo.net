import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import messages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { WaitingInviteNotice } = await import('@features/trip/trip-list/waiting-invite-notice')

const { title, description } = messages.trips.waitingInvite

test('초대가 기다린다는 것과 이메일을 확인하는 방법을 알린다', () => {
    render(<WaitingInviteNotice />)

    expect(screen.getByText(title)).toBeTruthy()
    expect(screen.getByText(description)).toBeTruthy()
})
