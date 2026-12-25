import { describe, expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import type { UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import type { TextEdit } from '@features/blog/markdown-editor/markdown-editor.type'
import { ApiError } from '@shared/api/api-error'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { useImageUpload } = await import('@features/blog/editor/use-image-upload')

const { showSuccess, showError } = setUpFakeToast()

const createImage = (name = '그림.png', type = 'image/png', content = 'x') => new File([content], name, { type })

const setUp = (text: string, position: number) => {
    const state: { edit: TextEdit } = { edit: { text, selection: { start: position, end: position } } }
    const upload = Promise.withResolvers<UploadedBlogImage>()
    const uploadImage = mock(() => upload.promise)
    const { result } = renderHook(() =>
        useImageUpload({
            readText: () => state.edit.text,
            readSelection: () => state.edit.selection,
            applyEdit: (edit) => {
                state.edit = edit
            },
            uploadImage,
        }),
    )
    const select = (file: File) =>
        act(async () => {
            result.current.handleImageButtonClick()
            void result.current.handleFilesSelect([file])
        })

    return { state, upload, uploadImage, result, select }
}

describe('useImageUpload', () => {
    test('올리는 동안 자리를 표시하고 끝나면 이스케이프한 이름의 그림으로 바꾼다', async () => {
        const { state, upload, result, select } = setUp('앞뒤', 1)
        await select(createImage('a[1].png'))
        expect([state.edit.text, result.current.isUploading]).toEqual(['앞\n\n[업로드 중 1: a[1].png]\n\n뒤', true])

        state.edit = { text: `${state.edit.text}!`, selection: { start: state.edit.text.length + 1, end: state.edit.text.length + 1 } }
        await act(async () => upload.resolve({ id: '1', url: 'https://example.com/a.png' }))

        const expected = String.raw`![a\[1\].png](https://example.com/a.png)`
        expect(state.edit.text).toBe(`앞\n\n${expected}\n\n뒤!`)
        expect(state.edit.selection.start).toBe(state.edit.text.length)
        expect([result.current.isUploading, showSuccess.mock.calls]).toEqual([false, [['이미지가 업로드되었습니다']]])
    })

    test.each([
        ['UNAUTHORIZED', '로그인이 풀렸습니다. 다시 로그인해 주세요'],
        ['NETWORK', '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요'],
        ['UPLOAD_FAILED', '업로드 서버가 이미지를 받지 않았습니다. 잠시 뒤 다시 시도해 주세요'],
        ['UNKNOWN', '이미지 업로드에 실패했습니다'],
    ])('%s 로 실패하면 이유를 알리고 본문을 되돌린다', async (code, message) => {
        const { state, upload, result, select } = setUp('앞뒤', 1)
        await select(createImage())
        await act(async () => upload.reject(new ApiError(code)))

        expect(state.edit).toEqual({ text: '앞뒤', selection: { start: 1, end: 1 } })
        expect([result.current.isUploading, showError.mock.calls]).toEqual([false, [[message]]])
    })

    test.each([
        [createImage('a.svg', 'image/svg+xml'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
        [createImage('a.heic', 'image/heic'), 'JPG, PNG, WebP, GIF 이미지만 업로드 가능합니다'],
        [createImage('a.png', 'image/png', ''), '빈 파일은 업로드할 수 없습니다'],
    ])('올릴 수 없는 파일은 보내지 않는다: %#', async (file, message) => {
        const { state, uploadImage, select } = setUp('앞뒤', 1)
        await select(file)

        expect([uploadImage.mock.calls.length, state.edit.text, showError.mock.calls]).toEqual([0, '앞뒤', [[message]]])
    })
})
