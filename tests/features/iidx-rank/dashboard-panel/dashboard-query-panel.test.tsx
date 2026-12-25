import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import messages from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { DashboardQueryPanel } = await import('@features/iidx-rank/dashboard-panel/dashboard-query-panel')

const TITLE = messages.home.boardTitle
const ERROR = messages.home.boardLoadError
const LOADING = messages.home.boardLoading

const renderPanel = (props: Partial<ComponentProps<typeof DashboardQueryPanel<string>>>) =>
    render(
        <DashboardQueryPanel<string>
            title={TITLE}
            data={undefined}
            isError={false}
            isRetrying={false}
            onRetry={() => {}}
            errorMessage={ERROR}
            loadingLabel={LOADING}
            {...props}>
            {(data) => <p>{data}</p>}
        </DashboardQueryPanel>,
    )

test('받은 내용은 다시 조회하다 실패해도 남는다', () => {
    renderPanel({ data: '내용', isError: true })

    expect(screen.getByText('내용')).toBeTruthy()
    expect(screen.queryByText(ERROR)).toBeNull()
})

test('받은 내용이 없고 실패하면 오류와 다시 시도를 보인다', () => {
    const onRetry = mock()
    renderPanel({ isError: true, onRetry })
    fireEvent.click(screen.getByRole('button', { name: messages.common.retry }))

    expect(screen.getByText(ERROR)).toBeTruthy()
    expect(onRetry).toHaveBeenCalledTimes(1)
})

test('처음 조회하는 동안에는 불러오는 자리만 보인다', () => {
    renderPanel({ empty: '비어 있음' })

    expect(screen.getByRole('status', { name: LOADING })).toBeTruthy()
    expect(screen.queryByText('비어 있음')).toBeNull()
})

test('받은 내용이 비어 있으면 빈 상태가 내용을 대신한다', () => {
    renderPanel({ data: '내용', empty: '비어 있음' })

    expect(screen.getByText('비어 있음')).toBeTruthy()
    expect(screen.queryByText('내용')).toBeNull()
})
