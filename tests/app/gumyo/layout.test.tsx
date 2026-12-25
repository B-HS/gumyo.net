import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'

mock.module('next/headers', () => ({ headers: async () => new Headers() }))
mock.module('@shared/ui/fonts', () => ({ monoFont: { variable: 'mono' } }))

const { default: RootLayout } = await import('@app/sites/gumyo/layout')
const { metadata: adminMetadata } = await import('@app/sites/gumyo/admin/layout')
const { metadata: manageMetadata } = await import('@app/sites/gumyo/manage/layout')
const { default: ErrorPage } = await import('@app/sites/gumyo/error')

test('화면 높이를 고정하지 않고 알림 영역을 넣는다', async () => {
    const root = new DOMParser().parseFromString(renderToStaticMarkup(await RootLayout({ children: <p>본문</p> })), 'text/html')

    expect(root.body.className).toContain('min-h-dvh')
    expect(root.body.className).not.toContain('overflow-hidden')
    expect(root.querySelector('[aria-label^="알림"]')).not.toBeNull()
})

test('관리 화면과 내 화면은 검색에서 막는다', () => {
    ;[adminMetadata, manageMetadata].forEach(({ robots }) => expect(robots).toEqual({ index: false, follow: false }))
})

test('오류 화면의 다시 시도는 화면을 다시 읽는다', async () => {
    const retry = mock()
    render(<ErrorPage error={new Error('실패')} retry={retry} />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('화면을 불러오지 못했습니다')
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(1))
})
