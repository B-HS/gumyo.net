import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC, ReactElement } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { boardPostQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import type { Post } from '@entities/iidx-rank/board/board.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import common from '@shared/messages/common/ko.json'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const VIEWER_ID = '0b9f3c52-6a3e-4c53-9a53-0d8a6f1f2c11'
const FILE_ID = 'board/7f0f5d4e-0f5b-4b0e-9a55-3c1f0c7d2a10.png'
const push = mock()
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const createBody = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
const POST: Post = {
    id: '3d0c2f0e-52cb-4d39-8a0b-6a1f8d9c7e21',
    kind: 'general',
    title: '저장한 글',
    author: { handle: 'player', name: 'player', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: '2026-12-25T00:00:00.000Z',
    updatedAt: '2026-12-25T00:00:00.000Z',
    content: createBody('저장한 본문'),
    canEdit: true,
    canDelete: true,
}

const navigation = await import('next/navigation')

mockNextIntl(ko)
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ push }) }))
mock.module('@entities/iidx-rank/auth/use-viewer-identity', () => ({
    useViewerIdentity: (initialUserId: string | null) => ({ isAligned: true, viewerId: initialUserId }),
}))
mock.module('@widgets/iidx-rank/auth/auth-dialog', () => ({ AuthDialog: ({ children }: { children: ReactElement }) => children }))
const { showSuccess, showError } = setUpFakeToast()

const { BoardPostCreate } = await import('@widgets/iidx-rank/board-editor/board-post-create')
const { BoardPostEdit } = await import('@widgets/iidx-rank/board-editor/board-post-edit')

const open = (element: ReactElement, queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })) =>
    render(
        <QueryClientProvider client={queryClient}>
            <TooltipProvider>{element}</TooltipProvider>
        </QueryClientProvider>,
    )
const openCreate = async (isAdmin = false) => {
    open(<BoardPostCreate initialUserId={VIEWER_ID} initialIsAdmin={isAdmin} />)
    await screen.findByRole('toolbar')
}
const openEdit = async (post: Post, cachedPost = post) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(boardPostQueryOptions(post.id).queryKey, cachedPost)
    open(<BoardPostEdit initialPost={post} initialUserId={VIEWER_ID} />, queryClient)
    await screen.findByRole('toolbar')
}
const stubApi = (respond: () => Response) => {
    const calls: { method?: string; path: string; body: unknown }[] = []
    const answer = async (input: RequestInfo | URL, { method, body }: RequestInit = {}) => {
        calls.push({ method, path: String(input), body: typeof body === 'string' ? JSON.parse(body) : undefined })
        return respond()
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: () => undefined }))

    return calls
}
const getTitle = () => screen.getByRole<HTMLInputElement>('textbox', { name: ko.board.titleLabel })
const getBody = () => screen.getByRole('textbox', { name: ko.board.contentLabel })
const fillTitle = (value: string) => act(async () => fireEvent.change(getTitle(), { target: { value } }))
const paste = (clipboard: { html?: string; files?: File[] }) =>
    act(async () => {
        const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
            clipboardData: { files: clipboard.files ?? [], getData: (type: string) => (type === 'text/html' ? (clipboard.html ?? '') : '') },
        })
        getBody().dispatchEvent(event)
    })
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => push.mockClear())
afterEach(() => mock.restore())

describe('글쓰기', () => {
    test('회원의 새 글은 종류를 고르지 않고 서버가 아는 항목만 보낸 뒤 글로 간다', async () => {
        const calls = stubApi(() => createDataResponse(POST))
        await openCreate()
        expect(screen.queryByRole('radiogroup', { name: ko.board.kindLabel })).toBeNull()

        await fillTitle('새 글')
        await paste({ html: '<p>첫 문장</p>' })
        await press(ko.board.postSubmit)

        await waitFor(() => expect(push.mock.calls).toEqual([[`/board/${POST.id}`]]))
        expect(calls).toEqual([
            { method: 'POST', path: '/api/board/posts', body: { kind: 'general', title: '새 글', content: createBody('첫 문장') } },
        ])
        expect(showSuccess.mock.calls).toEqual([[ko.board.postCreateSuccess]])
    })

    test('관리자는 공지를 고를 수 있다', async () => {
        const calls = stubApi(() => createDataResponse(POST))
        await openCreate(true)
        await act(async () => fireEvent.click(screen.getByRole('radio', { name: ko.board.kindNotice })))
        await fillTitle('알림')
        await paste({ html: '<p>본문</p>' })
        await press(ko.board.postSubmit)

        await waitFor(() => expect(calls).toHaveLength(1))
        expect(calls[0]?.body).toMatchObject({ kind: 'notice' })
    })

    test('거절되면 쓰던 글과 이유가 폼 안에 남는다', async () => {
        stubApi(() => createErrorResponse(429, 'RATE_LIMITED', '제한'))
        await openCreate()
        await fillTitle('새 글')
        await paste({ html: '<p>첫 문장</p>' })
        await press(ko.board.postSubmit)

        expect((await screen.findByRole('alert')).textContent).toBe(ko.board.errorRateLimited)
        expect([getTitle().value, getTitle().readOnly, getBody().textContent]).toEqual(['새 글', false, '첫 문장'])
        expect([push.mock.calls, showError.mock.calls]).toEqual([[], []])
    })

    test('로그인하지 않았으면 안내만 보인다', () => {
        open(<BoardPostCreate initialUserId={null} initialIsAdmin={false} />)
        expect(screen.getByText(ko.board.signInTitle)).toBeDefined()
        expect(screen.queryByRole('textbox')).toBeNull()
    })
})

describe('본문의 그림', () => {
    test.each([
        [429, 'RATE_LIMITED', ko.common.uploadRateLimited],
        [503, 'FILE_STORAGE_UNAVAILABLE', ko.common.uploadStorageUnavailable],
        [500, 'INTERNAL_ERROR', undefined],
    ])('그림 올리기가 %i 로 실패하면 이유를 나누어 알린다', async (status, code, description) => {
        stubApi(() => createErrorResponse(status, code, '실패'))
        await openCreate()
        await paste({ files: [new File(['x'], 'photo.png', { type: 'image/png' })] })

        await waitFor(() => expect(showError.mock.calls).toEqual([[ko.board.imageUploadError, { id: 'board-image-upload-error', description }]]))
    })

    test('빈 파일, 다른 형식, 큰 파일은 올리지 않고 이유를 알린다', async () => {
        const calls = stubApi(() => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
        await openCreate()
        const large = new File(['x'], 'large.png', { type: 'image/png' })
        Object.defineProperty(large, 'size', { value: 4 * 1024 * 1024 + 1 })
        await paste({ files: [new File([], 'empty.png', { type: 'image/png' })] })
        await paste({ files: [new File(['x'], 'note.svg', { type: 'image/svg+xml' })] })
        await paste({ files: [large] })

        await waitFor(() =>
            expect(showError.mock.calls.map(([message]) => message)).toEqual([
                ko.common.emptyFile,
                ko.board.imageTypeError,
                ko.board.imageSizeError.replace('{megabytes}', '4'),
            ]),
        )
        expect(calls).toEqual([])
    })

    test('올린 그림이 본문에 들어간다', async () => {
        const url = `/api/files/${FILE_ID}`
        const calls = stubApi(() => createDataResponse({ id: FILE_ID, url }))
        await openCreate()
        await paste({ files: [new File(['x'], 'photo.png', { type: 'image/png' })] })

        await waitFor(() => expect(getBody().querySelector('img:not(.ProseMirror-separator)')?.getAttribute('src')).toBe(url))
        expect(calls.map(({ path }) => path)).toEqual(['/api/uploads'])
    })

    test('이 게시판에 올리지 않은 그림이 든 글은 막고 이유를 보인다', async () => {
        const calls = stubApi(() => createDataResponse(POST))
        await openEdit({
            ...POST,
            content: { type: 'doc', content: [{ type: 'image', attrs: { src: 'https://example.com/a.png' } }] },
        })
        await fillTitle('바꾼 글')
        await press(common.save)

        expect(await screen.findByText(ko.board.contentForeignImage)).toBeDefined()
        expect(calls).toEqual([])
    })
})

describe('글 수정', () => {
    test('제목과 본문만 보내고 글로 돌아간다', async () => {
        const calls = stubApi(() => createDataResponse(POST))
        await openEdit(POST)
        await fillTitle('바꾼 글')
        await press(common.save)

        await waitFor(() => expect(push.mock.calls).toEqual([[`/board/${POST.id}`]]))
        expect(calls.filter(({ method }) => method === 'PATCH').map(({ path, body }) => ({ path, body }))).toEqual([
            { path: `/api/board/posts/${POST.id}`, body: { title: '바꾼 글', content: POST.content } },
        ])
    })

    test('남아 있던 옛 조회보다 서버가 방금 읽은 글로 시작한다', async () => {
        stubApi(() => createDataResponse(POST))
        await openEdit({ ...POST, title: '다른 탭에서 고친 글', updatedAt: '2026-12-25T01:00:00.000Z' }, POST)
        expect(getTitle().value).toBe('다른 탭에서 고친 글')
    })

    test('공지는 종류를 바꿀 수 없고 배지로 보인다', async () => {
        stubApi(() => createDataResponse(POST))
        await openEdit({ ...POST, kind: 'notice' })
        expect(screen.getByText(ko.board.kindNotice)).toBeDefined()
        expect(screen.queryByRole('radiogroup', { name: ko.board.kindLabel })).toBeNull()
    })

    test('고칠 수 없는 글은 글로 돌아가는 안내를 보인다', () => {
        stubApi(() => createDataResponse(POST))
        open(<BoardPostEdit initialPost={{ ...POST, canEdit: false }} initialUserId={VIEWER_ID} />)
        expect(screen.getByRole('link', { name: ko.board.backToPost }).getAttribute('href')).toBe(`/board/${POST.id}`)
        expect(screen.queryByRole('textbox')).toBeNull()
    })
})
