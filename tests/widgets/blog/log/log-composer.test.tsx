import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import type { MessageCreateRequest } from '@entities/blog-message/blog-message.schema'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { TIMESTAMP } from '@tests/support/fake-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'

const OWNER = { id: OWNER_USER_ID, name: '주인', image: null }
const ALREADY_PUBLISHED = '고치기 전의 로그가 이미 게시되었습니다. 고친 글도 올리려면 다시 게시해 주세요'
const CHECK_FAILED = '앞서 보낸 로그가 게시되었는지 확인하지 못해 보내지 않았습니다. 잠시 뒤 다시 시도해 주세요'
const TOO_LONG = '본문은 10000자까지 쓸 수 있습니다'
const createMessage = (id: string, user = OWNER) => ({
    id,
    userId: user.id,
    body: `본문 ${id}`,
    replyToId: null,
    retweetOfId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    deletedAt: null,
    images: [],
    user,
})

const createLog = mock<(input: MessageCreateRequest) => Promise<ActionResult<{ id: string }>>>()
const uploadImages = mock<(files: readonly File[]) => Promise<{ uploaded: UploadedBlogImage[]; errors: ApiError[] }>>()
const { showSuccess, showError } = setUpFakeToast()

mock.module('@shared/blog/lib/images/profile.jpeg', () => ({ default: { src: '/profile.jpeg', width: 100, height: 100 } }))
mock.module('@shared/blog/lib/images/seyanaprofile.png', () => ({ default: { src: '/log.png', width: 100, height: 100 } }))
mock.module('@entities/blog-message/blog-message.action', () => ({ createMessageAction: createLog }))
const imageApi = await import('@entities/blog-image/blog-image.api')
mock.module('@entities/blog-image/blog-image.api', () => ({ ...imageApi, uploadBlogImages: uploadImages }))

const fetchTimeline = spyOn(globalThis, 'fetch')
const { LogComposer } = await import('@widgets/blog/log/log-composer.client')

const answerTimeline = (ids: string[]) =>
    fetchTimeline.mockImplementation(
        Object.assign(
            async () =>
                Response.json({
                    success: true,
                    data: { content: ids.map((id) => createMessage(id)), nextCursor: null, totalElements: ids.length },
                }),
            { preconnect: () => undefined },
        ),
    )

const getField = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: '메시지 작성' })
const getPublish = () => screen.getByRole<HTMLButtonElement>('button', { name: '게시' })
const getFileInput = () => screen.getByLabelText<HTMLInputElement>('첨부할 이미지 파일')
const write = (value: string) => fireEvent.change(getField(), { target: { value } })
const publish = () => act(async () => fireEvent.submit(getField()))
const selectFiles = (files: File[]) => act(async () => fireEvent.change(getFileInput(), { target: { files } }))
const createFile = (type = 'image/png', content = 'x') => new File([content], 'a', { type })
const readSent = () => createLog.mock.calls.map(([input]) => input)

const renderComposer = (role = 'admin') => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(sessionQueryOptions().queryKey, { user: { ...OWNER, email: 'owner@example.com', role }, permissions: {} })
    render(<LogComposer />, { wrapper: createQueryWrapper(queryClient) })
}

beforeEach(() => {
    createLog.mockReset()
    createLog.mockImplementation(async ({ id = '' }) => ({ success: true, data: { id } }))
    uploadImages.mockReset()
    fetchTimeline.mockReset()
    answerTimeline([])
})

describe('작성', () => {
    test('관리자에게만 보인다', () => {
        renderComposer('editor')
        expect(screen.queryByRole('textbox')).toBeNull()
    })

    test('게시하면 비우고 다음 로그에는 새 id 를 쓴다', async () => {
        renderComposer()
        write('  첫 로그  ')
        await publish()
        await waitFor(() => expect(showSuccess.mock.calls).toEqual([['메시지가 생성되었습니다']]))
        await waitFor(() => expect(getField().value).toBe(''))

        write('첫 로그')
        await publish()
        const [first, second] = readSent()
        expect(first).toMatchObject({ body: '첫 로그', imageIds: [] })
        expect(second?.id).not.toBe(first?.id)
        expect(fetchTimeline).not.toHaveBeenCalled()
    })

    test('10,001자면 이유를 입력칸에 잇고 게시하지 않는다', async () => {
        renderComposer()
        write('가'.repeat(10_001))

        expect(screen.getByRole('alert').textContent).toBe(TOO_LONG)
        expect(getField().getAttribute('aria-invalid')).toBe('true')
        expect(getField().getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
        expect(getPublish().disabled).toBe(true)
        await publish()
        expect(createLog).not.toHaveBeenCalled()
    })
})

describe('다시 보내기', () => {
    const failFirst = async () => {
        createLog.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        renderComposer()
        write('처음 글')
        await publish()
        await waitFor(() => expect(showError.mock.calls).toEqual([['서버에 연결하지 못했습니다. 네트워크를 확인해 주세요']]))
        expect(getField().value).toBe('처음 글')
        return readSent()[0]?.id ?? ''
    }

    test('그대로면 같은 id 로 보낸다', async () => {
        const firstId = await failFirst()
        await publish()

        expect(readSent()).toEqual([
            { id: firstId, body: '처음 글', imageIds: [] },
            { id: firstId, body: '처음 글', imageIds: [] },
        ])
        expect(fetchTimeline).not.toHaveBeenCalled()
    })

    test('고쳤고 처음 글이 없으면 새 id 로 보낸다', async () => {
        const firstId = await failFirst()
        write('고친 글')
        await publish()

        const sent = readSent()[1]
        expect(sent?.body).toBe('고친 글')
        expect(sent?.id).not.toBe(firstId)
    })

    test('고쳤는데 처음 글이 이미 있으면 알리고 폼을 남긴 뒤 다음에 새 id 로 보낸다', async () => {
        const firstId = await failFirst()
        answerTimeline([firstId])
        write('고친 글')
        await publish()

        await waitFor(() => expect(showError.mock.calls.at(-1)).toEqual([ALREADY_PUBLISHED]))
        expect(getField().value).toBe('고친 글')
        expect(readSent().filter(({ body }) => body === '고친 글')).toEqual([])

        await publish()
        const sent = readSent().filter(({ body }) => body === '고친 글')
        expect(sent).toHaveLength(1)
        expect(sent[0]?.id).not.toBe(firstId)
    })

    test('처음 글이 있는지 확인하지 못하면 보내지 않고 알린다', async () => {
        await failFirst()
        fetchTimeline.mockRejectedValue(new TypeError('Failed to fetch'))
        write('고친 글')
        await publish()

        await waitFor(() => expect(showError.mock.calls.at(-1)).toEqual([CHECK_FAILED]))
        expect(createLog).toHaveBeenCalledTimes(1)
        expect(getField().value).toBe('고친 글')
    })
})

describe('그림', () => {
    test.each([
        ['svg', createFile('image/svg+xml'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
        ['heic', createFile('image/heic'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
        ['빈 파일', createFile('image/png', ''), '빈 파일은 업로드할 수 없습니다'],
    ])('%s 이 섞이면 하나도 올리지 않는다', async (_name, file, message) => {
        renderComposer()
        await selectFiles([createFile(), file])

        expect(showError.mock.calls).toEqual([[message]])
        expect(uploadImages).not.toHaveBeenCalled()
    })

    test('일부만 올라가면 올라간 것을 붙여 게시하고 나머지의 까닭을 알린다', async () => {
        uploadImages.mockResolvedValueOnce({
            uploaded: [{ id: 'image-1', url: 'https://example.com/a.png' }],
            errors: [new ApiError('UPLOAD_FAILED')],
        })
        renderComposer()
        await selectFiles([createFile(), createFile()])

        await waitFor(() => expect(screen.getByRole('list', { name: '첨부한 이미지' }).children).toHaveLength(1))
        expect(showSuccess.mock.calls).toEqual([['1개의 이미지가 업로드되었습니다']])
        expect(showError.mock.calls).toEqual([['업로드 서버가 이미지를 받지 않았습니다. 잠시 뒤 다시 시도해 주세요']])

        createLog.mockResolvedValueOnce(createActionFailure(new ApiError('UNAUTHORIZED')))
        write('그림')
        await publish()
        await waitFor(() => expect(showError.mock.calls.at(-1)).toEqual(['로그인이 풀렸습니다. 다시 로그인해 주세요']))
        expect(readSent()[0]?.imageIds).toEqual(['image-1'])
        expect(screen.getByRole('list', { name: '첨부한 이미지' }).children).toHaveLength(1)

        await publish()
        await waitFor(() => expect(screen.queryByRole('list', { name: '첨부한 이미지' })).toBeNull())
    })
})
