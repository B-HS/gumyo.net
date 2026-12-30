import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { MemoClipDialog } from '@features/memo-clip/memo-clip-dialog.client'
import type { Locale } from '@shared/i18n/locale'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const MAIL: ConnectionTarget = { kind: 'mail', messageId: 12 }
const PAGE = { id: 'plan', kind: 'page', title: '회의 준비', updatedAt: '2027-01-04T01:00:00.000Z' }
const CONNECTED = { id: 'c1', kind: 'mail', messageId: 12, page: { id: 'old', title: '' } }

type Hub = { connected?: readonly unknown[]; hasFailed?: boolean }

const start = ({ connected = [], hasFailed = false }: Hub = {}, target: ConnectionTarget = MAIL, locale: Locale = 'ko') => {
    const onClose = mock()
    const calls = stubHub(({ path, method, body }) => {
        if (path === '/api/memo/connections/query') return createDataResponse(connected)
        if (path === '/api/memo/pages/query') return createDataResponse({ items: [PAGE, { ...PAGE, id: 'f1', kind: 'folder' }], nextCursor: null })
        if (hasFailed) return createErrorResponse(503, 'MEMO_BUSY', 'later')
        if (path === '/api/memo/clips' && method === 'POST') return createDataResponse(body)
        return createDataResponse({})
    })
    render(<MemoClipDialog source={{ target, title: '견적서' }} locale={locale} onClose={onClose} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })
    const listSent = (path: string) => calls.filter((call) => call.path === path).map(({ body }) => body)
    return { onClose, listSent }
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('새 메모로 보내기', () => {
    test('메일은 제목만 보내고, 고르면 글도 옮기고 할 일로 시작한다', async () => {
        const { onClose, listSent } = start()
        fireEvent.change(screen.getByRole('textbox', { name: '제목' }), { target: { value: ' 견적 확인 ' } })
        await press(screen.getByRole('checkbox', { name: /할 일로 시작하기/ }))
        await press(screen.getByRole('button', { name: '메모 만들기' }))

        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
        expect(listSent('/api/memo/clips')).toEqual([
            { page: { id: expect.any(String), title: '견적 확인' }, target: MAIL, isTask: true, includesText: false },
        ])
    })

    test('다시 해도 같은 메모를 만들고, 실패하면 창을 닫지 않는다', async () => {
        const { onClose, listSent } = start({ hasFailed: true })
        const submit = screen.getByRole('button', { name: '메모 만들기' })
        await press(submit)
        await waitFor(() => expect(submit.getAttribute('aria-disabled') ?? submit.hasAttribute('disabled')).not.toBe(true))
        await press(submit)

        await waitFor(() => expect(listSent('/api/memo/clips')).toHaveLength(2))
        const [first, second] = listSent('/api/memo/clips')
        expect(first).toEqual(second)
        expect(onClose).not.toHaveBeenCalled()
    })

    test('기사와 파일에는 글을 옮길지 묻지 않고 무엇이 옮겨지는지 알린다', () => {
        start({}, { kind: 'article', articleId: 7 })

        expect(screen.queryByRole('checkbox', { name: /메일의 글도/ })).toBeNull()
        expect(screen.getByText('기사의 앞부분과 원문의 주소가 함께 옮겨집니다.')).toBeDefined()
    })
})

describe('있는 메모에 잇기', () => {
    test('폴더를 뺀 메모에서 골라 잇는다', async () => {
        const { onClose, listSent } = start()
        await press(screen.getByRole('radio', { name: '있는 메모' }))
        await press(await screen.findByRole('button', { name: /회의 준비/ }))

        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
        expect(listSent('/api/memo/pages/plan/connections')).toEqual([{ id: expect.any(String), ...MAIL }])
    })
})

test('이미 이은 메모를 새 탭에서 연다', async () => {
    start({ connected: [CONNECTED] })

    const link = await screen.findByRole('link', { name: /제목 없음/ })
    expect(link.getAttribute('href')).toBe('https://memo.gumyo.net/app/p/old')
    expect(link.getAttribute('target')).toBe('_blank')
})

test('사이트의 언어로 보인다', () => {
    start({}, MAIL, 'ja')

    expect(screen.queryByRole('button', { name: '메모 만들기' })).toBeNull()
    expect(screen.getByRole('dialog')).toBeDefined()
})
