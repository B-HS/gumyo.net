'use client'

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { updateWebResumeAction } from '@entities/web-resume/web-resume.action'
import { webResumeQueryOptions } from '@entities/web-resume/web-resume.api'
import { WEB_RESUME_ERROR_CODE, type WebResumeResponse } from '@entities/web-resume/web-resume.type'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

type WebResumeSave = Pick<WebResumeResponse, 'webResume' | 'revision'>

export const useGetWebResume = () => useSuspenseQuery(webResumeQueryOptions())

/**
 * Saves the resume, shows the saved version and then waits until it has been read again.
 * If that read fails, the saved version stays on the page, so the next edit does not start from the old text. While offline the save fails at once instead of waiting.
 * Pass the `revision` that the edit started from. If the resume was saved elsewhere since then, nothing is stored and a separate message says so.
 */
export const useUpdateWebResume = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async ({ webResume, revision }: WebResumeSave) =>
            unwrapActionResult(await runServerAction(() => updateWebResumeAction({ ...webResume, revision }))),
        networkMode: 'always',
        onSuccess: async (_result, { webResume }) => {
            queryClient.setQueryData(webResumeQueryOptions().queryKey, (cached) => cached && { ...cached, webResume })
            await queryClient.invalidateQueries({ queryKey: QUERY_KEY.WEB_RESUME.DETAIL })
            toast.success('이력서가 저장되었습니다')
        },
        onError: (error) => {
            if (error instanceof ApiError && error.code === WEB_RESUME_ERROR_CODE.CONFLICT) {
                toast.error('다른 곳에서 먼저 저장했습니다', {
                    description: '고친 내용은 저장되지 않았습니다. 필요한 내용을 복사한 뒤 편집을 취소하고 다시 시작해 주세요.',
                })
                return
            }

            toast.error('저장에 실패했습니다')
        },
    })
}
