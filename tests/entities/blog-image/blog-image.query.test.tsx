import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { onlineManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type * as blogImageApi from '@entities/blog-image/blog-image.api'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

const fetchBlogImageList = mock<typeof blogImageApi.fetchBlogImageList>()
const uploadBlogImages = mock<typeof blogImageApi.uploadBlogImages>()
const deleteBlogImage = mock<typeof blogImageApi.deleteBlogImage>()

mock.module('@entities/blog-image/blog-image.api', () => ({ fetchBlogImageList, uploadBlogImages, deleteBlogImage }))

const { blogImageListQueryOptions, useDeleteBlogImage, useUploadBlogImages } = await import('@entities/blog-image/blog-image.query')

const FILES = ['a.png', 'b.png'].map((name) => new File(['image'], name, { type: 'image/png' }))
const UPLOADED = { id: 'asset-1', url: 'https://image.test/a.webp' }

const renderImages = async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const { result } = renderHook(
        () => ({ list: useQuery(blogImageListQueryOptions()), upload: useUploadBlogImages(), remove: useDeleteBlogImage() }),
        { wrapper: createQueryWrapper(queryClient) },
    )
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))
    fetchBlogImageList.mockClear()
    return { result, queryClient }
}

beforeEach(() => {
    fetchBlogImageList.mockReset().mockResolvedValue([])
    uploadBlogImages.mockReset()
    deleteBlogImage.mockReset().mockResolvedValue(undefined)
})

afterEach(() => onlineManager.setOnline(true))

describe('이미지 목록', () => {
    test('로그아웃할 때 지우는 viewer 키 아래에 있다', async () => {
        const { queryClient } = await renderImages()

        expect(queryClient.getQueriesData({ queryKey: QUERY_KEY.VIEWER.ALL })).toEqual([[blogImageListQueryOptions().queryKey, []]])
    })
})

describe('올리기', () => {
    test('고른 파일을 한 번에 넘기고 목록을 한 번만 다시 받은 뒤에 끝난다', async () => {
        const refetch = Promise.withResolvers<[]>()
        const { result } = await renderImages()
        uploadBlogImages.mockResolvedValue({ uploaded: [UPLOADED, { ...UPLOADED, id: 'asset-2' }], errors: [] })
        fetchBlogImageList.mockReturnValue(refetch.promise)
        const onSettled = mock()

        act(() => result.current.upload.mutate(FILES, { onSettled }))
        await waitFor(() => expect(fetchBlogImageList).toHaveBeenCalledTimes(1))
        expect(uploadBlogImages.mock.calls).toEqual([[FILES]])
        expect(onSettled).not.toHaveBeenCalled()

        await act(async () => refetch.resolve([]))
        await waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1))
        expect(fetchBlogImageList).toHaveBeenCalledTimes(1)
    })

    test('일부만 실패해도 성공으로 끝나고 결과에 오류가 있다', async () => {
        const { result } = await renderImages()
        const outcome = { uploaded: [UPLOADED], errors: [new ApiError('UPLOAD_FAILED')] }
        uploadBlogImages.mockResolvedValue(outcome)

        await act(async () => expect(await result.current.upload.mutateAsync(FILES)).toEqual(outcome))
        expect(fetchBlogImageList).toHaveBeenCalledTimes(1)
    })

    test('관리자의 다른 조회는 다시 받지 않는다', async () => {
        const { result, queryClient } = await renderImages()
        queryClient.setQueryData(QUERY_KEY.VIEWER.ADMIN_POST_COUNTS, { draft: 1 })
        uploadBlogImages.mockResolvedValue({ uploaded: [UPLOADED], errors: [] })

        await act(() => result.current.upload.mutateAsync(FILES))
        await act(() => result.current.remove.mutateAsync({ id: 'asset-1' }))

        expect(fetchBlogImageList).toHaveBeenCalledTimes(2)
        expect(queryClient.getQueryState(QUERY_KEY.VIEWER.ADMIN_POST_COUNTS)?.isInvalidated).toBe(false)
    })

    test('하나도 올리지 못하면 목록을 다시 받지 않는다', async () => {
        const { result } = await renderImages()
        uploadBlogImages.mockResolvedValue({ uploaded: [], errors: [new ApiError('NETWORK')] })

        await act(() => result.current.upload.mutateAsync(FILES))
        expect(fetchBlogImageList).not.toHaveBeenCalled()
    })

    test('오프라인이어도 다시 연결될 때까지 기다리지 않는다', async () => {
        const { result } = await renderImages()
        onlineManager.setOnline(false)
        uploadBlogImages.mockResolvedValue({ uploaded: [], errors: [new ApiError('NETWORK')] })

        await act(async () => expect(await result.current.upload.mutateAsync(FILES)).toMatchObject({ errors: [{ code: 'NETWORK' }] }))
    })
})

describe('지우기', () => {
    test('목록을 다시 받은 뒤에 끝난다', async () => {
        const refetch = Promise.withResolvers<[]>()
        const { result } = await renderImages()
        fetchBlogImageList.mockReturnValue(refetch.promise)

        act(() => result.current.remove.mutate({ id: 'asset-1', force: true }))
        await waitFor(() => expect(fetchBlogImageList).toHaveBeenCalledTimes(1))
        expect(deleteBlogImage.mock.calls).toEqual([['asset-1', { force: true }]])
        expect(result.current.remove.isPending).toBe(true)

        await act(async () => refetch.resolve([]))
        await waitFor(() => expect(result.current.remove.isSuccess).toBe(true))
    })

    test('오프라인에서 실패하면 바로 오류를 돌려주고 목록은 그대로다', async () => {
        const { result } = await renderImages()
        onlineManager.setOnline(false)
        deleteBlogImage.mockRejectedValue(new ApiError('NETWORK'))

        act(() => result.current.remove.mutate({ id: 'asset-1' }))
        await waitFor(() => expect(result.current.remove.error?.code).toBe('NETWORK'))
        expect(fetchBlogImageList).not.toHaveBeenCalled()
    })
})
