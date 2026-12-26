'use client'

import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { updateSearchParams } from '@shared/lib/search-params'

type ConnectResultOptions = { successMessage: string; isConfirmed?: boolean; errorMessageByCode?: Readonly<Record<string, string>> }

const SUCCESS_PARAM = 'success'
const ERROR_PARAM = 'error'
const ERROR_DESCRIPTION_PARAM = 'error_description'
const COMMON_MESSAGE_BY_CODE = {
    oauth_denied: '연결을 취소했습니다.',
    UNAUTHORIZED: '로그인이 끊겼습니다. 다시 로그인하세요.',
    SERVICE_NOT_CONFIGURED: '아직 설정되지 않은 기능입니다.',
    RATE_LIMIT_EXCEEDED: '요청이 많습니다. 잠시 뒤 다시 시도하세요.',
    SERVICE_UNAVAILABLE: '지금은 사용할 수 없습니다. 잠시 뒤 다시 시도하세요.',
} as const
const FALLBACK_MESSAGE = '연결하지 못했습니다. 잠시 뒤 다시 시도하세요.'

/**
 * Tells once how connecting an account ended when the hub sends the user back with `success` or `error`, and removes the result from the address.
 * @param options - `isConfirmed` is false when the loaded data does not show the connection, so that `success` in the address stays silent
 */
export const useConnectResult = ({ successMessage, isConfirmed = true, errorMessageByCode = {} }: ConnectResultOptions) => {
    const showResult = useEffectEvent(() => {
        const params = new URLSearchParams(window.location.search)
        const errorCode = params.get(ERROR_PARAM)
        const isConnected = params.has(SUCCESS_PARAM)
        if (errorCode === null && !isConnected) return

        updateSearchParams({ [SUCCESS_PARAM]: null, [ERROR_PARAM]: null, [ERROR_DESCRIPTION_PARAM]: null })
        if (errorCode === null) {
            if (isConfirmed) toast.success(successMessage)
            return
        }

        const messages = new Map(Object.entries({ ...COMMON_MESSAGE_BY_CODE, ...errorMessageByCode }))
        toast.error(messages.get(errorCode) ?? FALLBACK_MESSAGE)
    })

    useEffect(() => showResult(), [])
}
