import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { RbmsLoadError } = await import('@features/rbms/load-error/rbms-load-error')

const REQUEST_FAILED = ko.pages.state.requestFailed

test('설명을 주지 않으면 요청이 실패했다고 알린다', () => {
    render(<RbmsLoadError title='제목' onRetry={() => undefined} />)

    expect(screen.getByText(REQUEST_FAILED)).toBeTruthy()
    expect(screen.getByRole('button', { name: ko.pages.shared.retry })).toBeTruthy()
})

test('준 설명이 있으면 그것을 보인다', () => {
    render(<RbmsLoadError title='제목' description='다른 설명' onRetry={() => undefined} />)

    expect(screen.getByText('다른 설명')).toBeTruthy()
    expect(screen.queryByText(REQUEST_FAILED)).toBeNull()
})
