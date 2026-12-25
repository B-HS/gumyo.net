'use client'

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { updateWebResumeAction } from '@entities/web-resume/web-resume.action'
import { webResumeQueryOptions } from '@entities/web-resume/web-resume.api'
import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { QUERY_KEY } from '@shared/query/query-key'

export const useGetWebResume = () => useSuspenseQuery(webResumeQueryOptions())

/**
 * Saves the resume, shows the saved version and then waits until it has been read again.
 * If that read fails, the saved version stays on the page, so the next edit does not start from the old text. While offline the save fails at once instead of waiting.
 */
export const useUpdateWebResume = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (webResume: WebResumeData) => unwrapActionResult(await runServerAction(() => updateWebResumeAction(webResume))),
        networkMode: 'always',
        onSuccess: async (_result, webResume) => {
            queryClient.setQueryData(webResumeQueryOptions().queryKey, (cached) => cached && { ...cached, webResume })
            await queryClient.invalidateQueries({ queryKey: QUERY_KEY.WEB_RESUME.DETAIL })
            toast.success('이력서가 저장되었습니다')
        },
        onError: () => toast.error('저장에 실패했습니다'),
    })
}
