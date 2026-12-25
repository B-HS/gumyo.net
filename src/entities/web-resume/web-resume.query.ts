'use client'

import { hashKey, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import { toast } from 'sonner'
import { updateWebResumeAction } from '@entities/web-resume/web-resume.action'
import { webResumeQueryOptions } from '@entities/web-resume/web-resume.api'
import { WEB_RESUME_ERROR_CODE, type WebResumeResponse } from '@entities/web-resume/web-resume.type'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { ApiError, isUnconfirmedStatus } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

type WebResumeSave = Pick<WebResumeResponse, 'webResume' | 'revision'>

const createSaveKey = ({ webResume, revision }: WebResumeSave) => hashKey([webResume, revision])

export const useGetWebResume = () => useSuspenseQuery(webResumeQueryOptions())

/**
 * Saves the resume, shows the saved version and then waits until it has been read again.
 * If that read fails, the saved version stays on the page, so the next edit does not start from the old text. While offline the save fails at once instead of waiting.
 * A save whose answer was lost may be stored all the same. If a later save then conflicts with exactly that version, it is sent once more on top of it.
 * Pass the `revision` that the edit started from. If the resume was saved elsewhere since then, nothing is stored and a separate message says so.
 */
export const useUpdateWebResume = () => {
    const unconfirmedSaveKeysRef = useRef<string[]>([])

    const queryClient = useQueryClient()

    const sendSave = async (save: WebResumeSave, baseRevision: WebResumeSave['revision']) => {
        const result = await runServerAction(() => updateWebResumeAction({ ...save.webResume, revision: baseRevision }))
        if (!result.success && isUnconfirmedStatus(result.error.status)) unconfirmedSaveKeysRef.current.push(createSaveKey(save))

        return result
    }

    const readOwnVersion = async (revision: WebResumeSave['revision']) => {
        if (unconfirmedSaveKeysRef.current.length === 0) return null

        try {
            const latest = await queryClient.fetchQuery({ ...webResumeQueryOptions(), staleTime: 0, networkMode: 'always' })
            return unconfirmedSaveKeysRef.current.includes(createSaveKey({ webResume: latest.webResume, revision })) ? latest : null
        } catch {
            return null
        }
    }

    return useMutation({
        mutationFn: async (save: WebResumeSave) => {
            const result = await sendSave(save, save.revision)
            if (result.success || result.error.code !== WEB_RESUME_ERROR_CODE.CONFLICT) return unwrapActionResult(result)

            const ownVersion = await readOwnVersion(save.revision)
            return unwrapActionResult(ownVersion ? await sendSave(save, ownVersion.revision) : result)
        },
        networkMode: 'always',
        onSuccess: async (_result, { webResume }) => {
            unconfirmedSaveKeysRef.current = []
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
