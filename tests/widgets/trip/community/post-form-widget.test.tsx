import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import * as uploadApi from '@entities/upload/upload.api'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import type { PostFormWidgetProps } from '@widgets/trip/community/post-form-widget'

const AUTHOR = { id: 'user-1', role: 'user' }
const POST_ID = '00000000-0000-4000-8020-000000000001'
const OWN_TRIP = { id: '00000000-0000-4000-8010-000000000001', title: '내 여행' }
const LINKED_TRIP = { id: '00000000-0000-4000-8010-000000000002', title: '남의 공개 여행', shareSlug: 'local-public', isPublic: true }
const IMAGE_URL = 'https://cdn.example.com/photo.jpg'
const { post: labels, rating } = ko.community
const { toolbar } = ko.richEditor

const createBody = (value: string): RichTextDocument => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }] })
const createPost = (body: RichTextDocument) => ({
    id: POST_ID,
    title: '저장한 글',
    body,
    boardKey: 'free',
    board: { key: 'free', name: '자유게시판', kind: 'free' as const },
    tripId: LINKED_TRIP.id,
    trip: LINKED_TRIP,
    author: { id: AUTHOR.id },
})

const router = { push: mock() }
const createPostAction = mock()
const updatePostAction = mock()
const uploadImage = mock<() => Promise<{ id: string; url: string }>>()
const getPostDetail = mock()
const requireUser = mock()
const { showError } = setUpFakeToast()

mockNextIntl(ko)
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
    ...navigation,
    useRouter: () => router,
    notFound: () => {
        throw new Error('not found')
    },
}))
mock.module('@entities/trip/community/community.action', () => ({
    updateCommentAction: mock(),
    createPostAction,
    updatePostAction,
    acceptCommentAction: mock(),
    blockUserAction: mock(),
    createCommentAction: mock(),
    deleteCommentAction: mock(),
    deletePostAction: mock(),
    togglePostLikeAction: mock(),
    unblockUserAction: mock(),
}))
mock.module('@entities/upload/upload.api', () => ({ ...uploadApi, uploadImage }))
mock.module('@entities/trip/auth/session.server', () => ({
    redirectToLogin: mock(),
    redirectToWelcome: mock(),
    requireUser,
    getServerSession: async () => ({ user: await requireUser() }),
}))
mock.module('@entities/trip/community/community.server', () => ({ getPostDetail }))
mock.module('@entities/trip/trip/trip.prefetch', () => ({ prefetchTripList: async () => undefined }))
mock.module('@entities/trip/capabilities/capabilities.server', () => ({ getTripCapabilities: async () => ({ uploads: true, storageBaseUrl: null }) }))

const { PostFormWidget } = await import('@widgets/trip/community/post-form-widget')
const { default: EditPostPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/boards/[key]/[postId]/edit/page')

const renderWidget = async (props: PostFormWidgetProps) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.LIST, [OWN_TRIP])
    const { container } = render(
        <TooltipProvider>
            <PostFormWidget {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await screen.findByRole('toolbar')
    return container
}

const getButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const getTitle = () => screen.getByRole('textbox', { name: labels.titleLabel })
const getBody = () => screen.getByRole('textbox', { name: labels.bodyLabel })
const fillTitle = (value: string) => act(async () => fireEvent.change(getTitle(), { target: { value } }))
const pressSubmit = () => act(async () => fireEvent.click(getButton(common.save)))
const pickImage = (container: HTMLElement) =>
    act(async () => {
        const input = container.querySelector('input[type=file]')
        if (input) fireEvent.change(input, { target: { files: [new File(['x'], 'photo.jpg', { type: 'image/jpeg' })] } })
    })

beforeEach(() => {
    for (const fake of [router.push, createPostAction, updatePostAction, uploadImage, getPostDetail, requireUser]) fake.mockReset()
    createPostAction.mockImplementation(async () => ({ success: true, data: { id: POST_ID, boardKey: 'free' } }))
    updatePostAction.mockImplementation(async () => ({ success: true, data: { id: POST_ID, boardKey: 'free' } }))
    uploadImage.mockImplementation(async () => ({ id: 'upload-1', url: IMAGE_URL }))
    requireUser.mockImplementation(async () => AUTHOR)
})

describe('글쓰기', () => {
    test('올린 그림과 고른 여행을 담아 글을 만들고 그 글로 간다', async () => {
        const container = await renderWidget({ mode: 'create', board: { key: 'free', kind: 'free' }, isUploadEnabled: true })
        await fillTitle('새 글')
        await act(async () => fireEvent.change(screen.getByRole('combobox', { name: labels.tripLabel }), { target: { value: OWN_TRIP.id } }))
        await pickImage(container)
        await waitFor(() => expect(getBody().querySelector('img')?.getAttribute('src')).toBe(IMAGE_URL))
        await pressSubmit()

        await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1))
        const [input] = createPostAction.mock.calls[0] ?? []
        expect(input).toMatchObject({ boardKey: 'free', title: '새 글', tripId: OWN_TRIP.id })
        expect(JSON.stringify(input.body)).toContain(IMAGE_URL)
        expect(router.push.mock.calls[0]?.[0]).toBe(`/boards/free/${POST_ID}`)
    })

    test('후기에만 평점이 있고, 고른 평점을 수로 보낸다', async () => {
        await renderWidget({ mode: 'edit', post: createPost(createBody('본문')), isUploadEnabled: true })
        expect(screen.queryByRole('combobox', { name: rating.label })).toBeNull()
        cleanup()

        const post = { ...createPost(createBody('본문')), board: { key: 'review', name: '여행 후기', kind: 'review' as const }, rating: 2 }
        await renderWidget({ mode: 'edit', post, isUploadEnabled: true })
        const field = screen.getByRole<HTMLSelectElement>('combobox', { name: rating.label })
        expect(field.value).toBe('2')

        await act(async () => fireEvent.change(field, { target: { value: '5' } }))
        await pressSubmit()
        await waitFor(() => expect(updatePostAction.mock.calls[0]?.[1]).toMatchObject({ rating: 5 }))
    })

    test('그림을 올리는 동안 저장을 막고, 실패하면 알리고 본문을 바꾸지 않는다', async () => {
        const { promise, reject } = Promise.withResolvers<{ id: string; url: string }>()
        uploadImage.mockImplementation(() => promise)
        const container = await renderWidget({ mode: 'edit', post: createPost(createBody('본문')), isUploadEnabled: true })
        await fillTitle('바꾼 글')
        await pickImage(container)
        expect(getButton(common.save).disabled).toBe(true)

        await act(async () => reject(new Error('offline')))
        await waitFor(() => expect(getButton(common.save).disabled).toBe(false))
        expect(showError).toHaveBeenCalledTimes(1)
        expect(getBody().querySelector('img')).toBeNull()
    })

    test('저장소가 없으면 그림 버튼이 막히고 이유가 본문의 안내로 보인다', async () => {
        await renderWidget({ mode: 'create', board: { key: 'free', kind: 'free' }, isUploadEnabled: false })
        const hint = document.getElementById(getBody().getAttribute('aria-describedby') ?? '')

        expect(getButton(toolbar.image).getAttribute('aria-disabled')).toBe('true')
        expect(hint?.textContent).toBe(ko.richEditor.uploadDisabled)
    })

    test('옛 편집기의 서식과 넣기 버튼이 모두 있다', async () => {
        await renderWidget({ mode: 'create', board: { key: 'free', kind: 'free' }, isUploadEnabled: true })
        Object.values(toolbar).forEach((name) => expect(getButton(name)).toBeDefined())
    })
})

describe('글 수정', () => {
    test('빈 본문은 번역한 문장으로 막는다', async () => {
        await renderWidget({ mode: 'edit', post: createPost(createBody(' ')), isUploadEnabled: true })
        await fillTitle('바꾼 글')
        await act(async () => {
            const form = getTitle().closest('form')
            if (form) fireEvent.submit(form)
        })

        await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(ko.validation.bodyRequired))
        expect(updatePostAction).not.toHaveBeenCalled()
    })

    test('목록에 없는 연결된 여행을 잃지 않고, 저장에 실패하면 입력을 남긴다', async () => {
        updatePostAction.mockImplementation(async () => ({ success: false, error: { code: 'INTERNAL_ERROR', status: 500 } }))
        await renderWidget({ mode: 'edit', post: createPost(createBody('본문')), isUploadEnabled: true })
        expect(screen.getByRole<HTMLSelectElement>('combobox', { name: labels.tripLabel }).selectedOptions[0]?.textContent).toBe(LINKED_TRIP.title)

        await fillTitle('바꾼 글')
        await pressSubmit()
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        expect(updatePostAction.mock.calls).toEqual([[POST_ID, { title: '바꾼 글', body: createBody('본문'), tripId: LINKED_TRIP.id, rating: null }]])
        expect([getButton(common.save).disabled, router.push.mock.calls.length]).toEqual([false, 0])
    })

    test.each([
        ['관리자라도 남의 글', { id: 'admin-1', role: 'admin' }, 'free'],
        ['다른 게시판의 주소', AUTHOR, 'qna'],
    ])('%s 은 404 다', async (_name, viewer, key) => {
        getPostDetail.mockImplementation(async () => createPost(createBody('본문')))
        requireUser.mockImplementation(async () => viewer)
        const props = { params: Promise.resolve({ locale: 'ko', key, postId: POST_ID }), searchParams: Promise.resolve({}) }

        await expect(EditPostPage(props)).rejects.toThrow('not found')
        expect(await generateMetadata(props)).toEqual({ title: ko.metadata.notFound.title })
    })

    test('글쓴이는 수정 화면을 연다', async () => {
        getPostDetail.mockImplementation(async () => createPost(createBody('본문')))
        const props = { params: Promise.resolve({ locale: 'ko', key: 'free', postId: POST_ID }), searchParams: Promise.resolve({}) }

        expect(await EditPostPage(props)).toBeDefined()
    })
})
