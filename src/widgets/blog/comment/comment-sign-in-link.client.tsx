'use client'

import { type FC, type MouseEvent, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { authClient } from '@entities/auth/auth-client'
import { toAuthRefusal } from '@entities/auth/to-auth-refusal'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { getErrorMessage, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'
import { isPlainLeftClick } from '@shared/lib/is-plain-left-click'
import { createLoginHref } from '@shared/lib/login-path'
import { GithubIcon } from '@shared/ui/github-icon'

export type CommentSignInLinkProps = { callbackPath: string }

const SIGN_IN_FAILED = 'GitHub 로그인을 시작하지 못했습니다. 잠시 뒤 다시 시도해 주세요'

export const CommentSignInLink: FC<CommentSignInLinkProps> = ({ callbackPath }) => {
    const loginHref = createLoginHref(callbackPath)

    const { pendingProvider, failure, signIn } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => callbackPath,
        getErrorPath: () => loginHref,
    })
    const isPending = pendingProvider !== null

    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainLeftClick(event)) return

        event.preventDefault()
        if (!isPending) void signIn('github')
    }

    useEffect(() => {
        if (failure) toast.error(getErrorMessage(toAuthRefusal(failure), RETRY_LATER_ERROR_MESSAGE, SIGN_IN_FAILED))
    }, [failure])

    return (
        <Button asChild variant='outline' size='sm'>
            <a href={loginHref} aria-busy={isPending} onClick={handleClick}>
                {isPending ? <Spinner aria-hidden='true' className='size-3.5 text-current' /> : <GithubIcon aria-hidden='true' />}
                GitHub로 계속하기
            </a>
        </Button>
    )
}
