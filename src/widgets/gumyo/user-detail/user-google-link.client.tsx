'use client'

import type { FC } from 'react'
import { toast } from 'sonner'
import { useLinkGoogle } from '@entities/auth/use-link-google'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { mergeSearch } from '@shared/lib/search-params'
import { BarButton } from '@shared/ui/bar-button'
import { GOOGLE_LINK_ERROR_MESSAGE } from '@widgets/gumyo/user-detail/google-link.constant'

type UserGoogleLinkProps = { email: string }

const FAILED_MESSAGE = '연결하지 못했습니다. 잠시 뒤 다시 시도하세요.'

/** Links the Google account of the signed-in user. Show it only to the user whose accounts are listed. */
export const UserGoogleLink: FC<UserGoogleLinkProps> = ({ email }) => {
    const { isLinking, linkGoogle } = useLinkGoogle({
        getCallbackPath: () => `${window.location.pathname}${mergeSearch(window.location.search, { success: 'true' })}`,
        getErrorPath: () => `${window.location.pathname}${window.location.search}`,
        onError: (error) => toast.error(getConsoleErrorMessage(error, FAILED_MESSAGE, GOOGLE_LINK_ERROR_MESSAGE)),
    })

    return <BarButton label='Google 연결' isBusy={isLinking} busyLabel='이동 중' onClick={() => linkGoogle(email)} />
}
