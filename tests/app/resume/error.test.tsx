import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

const navigation = await import('next/navigation')

let lang = 'ko'

mock.module('next/navigation', () => ({ ...navigation, useParams: () => ({ lang }) }))

const { default: ErrorPage } = await import('@app/sites/resume/[lang]/error')

const SECRET_MESSAGE = 'internal detail'

test.each([
    ['ko', '이력서를 불러오지 못했습니다', '다시 시도'],
    ['en', 'Could not load the resume', 'Try again'],
    ['jp', '履歴書を読み込めませんでした', '再試行'],
    ['xx', '이력서를 불러오지 못했습니다', '다시 시도'],
])('%s 의 문구로 안내하고 다시 시도한다', async (value, title, retryLabel) => {
    lang = value
    const retry = mock()
    render(<ErrorPage error={new Error(SECRET_MESSAGE)} reset={mock()} retry={retry} />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title)
    expect(screen.queryByText(SECRET_MESSAGE)).toBeNull()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: retryLabel })))
    expect(retry).toHaveBeenCalledTimes(1)
})
