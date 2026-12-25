import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import ErrorPage from '@app/sites/keyboard-studio/error'

test('오류 원문을 숨기고 다시 시도는 retry 를 한 번 부르며 홈은 새로 받는 링크다', async () => {
    const retry = mock()
    const { container } = render(<ErrorPage error={new Error('secret detail')} retry={retry} />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Something went wrong')
    expect(container.textContent).toContain('Reload the studio. Changes you have not exported are lost.')
    expect(container.textContent).not.toContain('secret detail')
    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/')

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Try again' })))
    expect(retry).toHaveBeenCalledTimes(1)
})
