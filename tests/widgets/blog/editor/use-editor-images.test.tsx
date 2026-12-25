import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

type UploadResult = { uploaded: { id: string; url: string }[]; errors: ApiError[] }

const UPLOADED: UploadResult = { uploaded: [{ id: 'a', url: 'https://image.test/a.png' }], errors: [] }
const uploadImages = mock<(files: readonly File[]) => Promise<UploadResult>>()
const removeImage = mock<(id: string, options: { force?: boolean }) => Promise<void>>()
const { showSuccess, showError } = setUpFakeToast()

mock.module('@entities/blog-image/blog-image.api', () => ({
    fetchBlogImageList: async () => [],
    uploadBlogImages: uploadImages,
    deleteBlogImage: removeImage,
}))

const { useEditorImages } = await import('@widgets/blog/editor/use-editor-images')

const renderImages = async () => {
    const { result } = renderHook(() => useEditorImages(), { wrapper: createQueryWrapper(new QueryClient()) })
    await waitFor(() => expect(result.current.imageListState).toBe('ready'))
    return result
}

const createFile = (type: string, content = 'x') => new File([content], '사진', { type })

beforeEach(() => {
    uploadImages.mockReset().mockResolvedValue(UPLOADED)
    removeImage.mockReset().mockResolvedValue()
})

test.each([
    ['svg', createFile('image/svg+xml'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
    ['heic', createFile('image/heic'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
    ['빈 파일', createFile('image/png', ''), '빈 파일은 업로드할 수 없습니다'],
])('%s 은 서버로 보내지 않고 까닭을 알린다', async (_, file, message) => {
    const images = await renderImages()
    await act(async () => images.current.uploadImageFiles([file]))

    expect(showError.mock.calls).toEqual([[message]])
    expect(uploadImages).not.toHaveBeenCalled()
})

test.each([
    ['NETWORK', '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요'],
    ['UNAUTHORIZED', '로그인이 풀렸습니다. 다시 로그인해 주세요'],
    ['UPLOAD_FAILED', '업로드 서버가 이미지를 받지 않았습니다. 잠시 뒤 다시 시도해 주세요'],
    ['SOMETHING', '이미지 업로드에 실패했습니다'],
])('%s 로 실패하면 까닭을 알리고 나머지 파일은 올린다', async (code, message) => {
    uploadImages.mockResolvedValueOnce({ uploaded: [], errors: [new ApiError(code)] })
    const images = await renderImages()
    await act(async () => images.current.uploadImageFiles([createFile('image/png'), createFile('image/webp')]))

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([['사진 업로드 완료']]))
    expect(showError.mock.calls).toEqual([[message]])
    expect(images.current.uploadingImages).toEqual([])
})

test('본문 편집기의 업로드는 올린 그림을 주고 실패하면 알리지 않고 거절한다', async () => {
    const images = await renderImages()
    expect(await act(() => images.current.uploadImageFile(createFile('image/png')))).toEqual(UPLOADED.uploaded[0])

    uploadImages.mockResolvedValueOnce({ uploaded: [], errors: [new ApiError('NETWORK')] })
    const [result] = await act(() => Promise.allSettled([images.current.uploadImageFile(createFile('image/png'))]))
    expect(result).toMatchObject({ status: 'rejected', reason: { code: 'NETWORK' } })
    expect(showError).not.toHaveBeenCalled()
})

test('쓰는 그림은 지우지 않고 알려 주고, 다시 확인하면 force 로 지운다', async () => {
    removeImage.mockRejectedValueOnce(new ApiError('BLOG_IMAGE_IN_USE', undefined, { status: 409 }))
    const images = await renderImages()
    expect(await act(() => images.current.deleteImage('a'))).toBe('inUse')
    expect([showSuccess.mock.calls.length, showError.mock.calls.length]).toEqual([0, 0])

    expect(await act(() => images.current.deleteImage('a', { force: true }))).toBe('deleted')
    expect(removeImage.mock.calls).toEqual([
        ['a', { force: false }],
        ['a', { force: true }],
    ])
    expect(showSuccess.mock.calls).toEqual([['이미지를 삭제했습니다']])
})

test('그 밖의 까닭으로 지우지 못하면 실패를 알린다', async () => {
    removeImage.mockRejectedValueOnce(new ApiError('FORBIDDEN'))
    const images = await renderImages()

    expect(await act(() => images.current.deleteImage('a'))).toBe('failed')
    expect(showError.mock.calls).toEqual([['이미지를 삭제하지 못했습니다']])
})
