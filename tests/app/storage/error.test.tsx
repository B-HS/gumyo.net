import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ErrorPage from '@app/sites/storage/error'
import { StorageProviders } from '@shared/storage/providers/storage-providers.client'

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => consoleError.mockClear())

test('오류의 문장은 콘솔에만 남기고 다시 시도와 홈으로 가는 길을 보인다', async () => {
    const error = new Error('ECONNREFUSED hub')
    const retry = mock()
    const { container } = render(
        <StorageProviders initialLocale='en'>
            <ErrorPage error={error} retry={retry} />
        </StorageProviders>,
    )

    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe('')
    expect(container.textContent).not.toContain(error.message)
    expect(consoleError).toHaveBeenCalledWith(error)
    expect(screen.getByRole('link').getAttribute('href')).toBe('/')

    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(1))
})
