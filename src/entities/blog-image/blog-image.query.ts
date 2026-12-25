'use client'

import { type QueryClient, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteBlogImage, fetchBlogImageList, uploadBlogImages } from '@entities/blog-image/blog-image.api'
import type { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

const refetchBlogImageList = (queryClient: QueryClient) => queryClient.invalidateQueries({ queryKey: QUERY_KEY.VIEWER.IMAGES })

export const blogImageListQueryOptions = () => queryOptions({ queryKey: QUERY_KEY.VIEWER.IMAGES, queryFn: () => fetchBlogImageList() })

/**
 * Uploads the files of one call together and settles after the image list is refetched once.
 * The mutation succeeds even when files fail, so read `errors` of the result. While offline it reports `NETWORK` instead of waiting.
 */
export const useUploadBlogImages = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (files: File[]) => uploadBlogImages(files),
        networkMode: 'always',
        onSuccess: async ({ uploaded }) => {
            if (uploaded.length > 0) await refetchBlogImageList(queryClient)
        },
    })
}

export const useDeleteBlogImage = () => {
    const queryClient = useQueryClient()

    return useMutation<void, ApiError, { id: string; force?: boolean }>({
        mutationFn: ({ id, force }) => deleteBlogImage(id, { force }),
        networkMode: 'always',
        onSuccess: () => refetchBlogImageList(queryClient),
    })
}
