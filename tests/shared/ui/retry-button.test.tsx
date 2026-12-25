import { describe, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render } from '@testing-library/react'
import { RetryButton } from '@shared/ui/retry-button'

const LABEL = '다시 시도'

const isBusy = (button: HTMLElement) => button.getAttribute('aria-busy') === 'true'

describe('RetryButton', () => {
    test('돌려준 Promise 가 끝날 때까지 잠기고 두 번 부르지 않는다', async () => {
        const request = Promise.withResolvers<void>()
        const onRetry = mock(() => request.promise)
        const button = render(<RetryButton label={LABEL} onRetry={onRetry} />).getByRole('button')

        await act(async () => fireEvent.click(button))
        fireEvent.click(button)
        expect(isBusy(button)).toBe(true)
        expect(onRetry).toHaveBeenCalledTimes(1)

        await act(async () => request.resolve())
        expect(isBusy(button)).toBe(false)
    })

    test('실패하면 기록만 남기고 다시 누를 수 있다', async () => {
        const error = new Error('offline')
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        const button = render(<RetryButton label={LABEL} onRetry={() => Promise.reject(error)} />).getByRole('button')

        await act(async () => fireEvent.click(button))

        expect(isBusy(button)).toBe(false)
        expect(logError).toHaveBeenCalledWith(error)
        logError.mockRestore()
    })

    test('다른 곳에서 시작한 재조회도 처리 중으로 보인다', () => {
        const button = render(<RetryButton label={LABEL} busyLabel='불러오는 중' isRetrying onRetry={mock()} />).getByRole('button', {
            name: `불러오는 중 ${LABEL}`,
        })

        expect(isBusy(button)).toBe(true)
    })
})
