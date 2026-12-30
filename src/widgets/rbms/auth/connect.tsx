'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useCreateAccount, useLinkAccount } from '@entities/rbms/account/account.query'
import type { AccountConnection, LinkedAccount } from '@entities/rbms/account/account.schema'
import { useIsSameViewer, useSignOut } from '@entities/rbms/auth/auth.query'
import type { SignInInput } from '@entities/rbms/auth/auth.schema'
import { useSignInErrorMessage } from '@entities/rbms/auth/use-sign-in-error-message'
import { PageFrame } from '@features/app-shell/page-frame'
import { ConnectIdentitySection } from '@features/auth/connect-identity-section'
import { ConnectSection } from '@features/auth/connect-section'
import { DISPLAY_NAME_MAX_LENGTH } from '@features/rbms/auth/account-limit.constant'
import { AccountLoginForm } from '@features/rbms/auth/account-login-form'
import { NewAccountForm, type NewAccountValues } from '@features/rbms/auth/new-account-form'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getPathname, Link, useRouter } from '@shared/i18n/navigation'
import { HOME_PATH } from '@shared/rbms/constants/route'

type ConnectProps = {
    /** The user whom the server drew the page for. */
    userId: string
    hub: NonNullable<AccountConnection['hub']>
    account: LinkedAccount | null
    /** The page to go on to, with its locale prefix. */
    nextPath: string | null
}

const OUTDATED_STATUSES: readonly number[] = [HTTP_STATUS.UNAUTHORIZED, HTTP_STATUS.FORBIDDEN, HTTP_STATUS.CONFLICT]

/** Lets somebody who came from GitHub or Google link the game account that they have, or begin a new one. With an account it says which one that is. */
export const Connect: FC<ConnectProps> = ({ userId, hub, account, nextPath }) => {
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const isSameViewer = useIsSameViewer(userId)
    const createAccount = useCreateAccount({ userId, mark: hub.mark })
    const linkAccount = useLinkAccount({ userId, mark: hub.mark })
    const { getRequestMessage } = useSignInErrorMessage()

    const homePath = getPathname({ href: HOME_PATH, locale })
    const signOut = useSignOut(() => window.location.replace(homePath))

    const isCreating = createAccount.isPending || createAccount.isSuccess
    const isLinking = linkAccount.isPending || linkAccount.isSuccess
    const isLeaving = signOut.isPending || signOut.isSuccess
    const shouldReadAgain = !isSameViewer && !isLeaving

    const goOn = () => window.location.replace(nextPath ?? homePath)

    const readAgainIfOutdated = (error: Error) => {
        if (isApiError(error) && OUTDATED_STATUSES.includes(error.status)) router.refresh()
    }

    const handleLink = (input: SignInInput) => {
        createAccount.reset()
        linkAccount.mutate(input, { onSuccess: goOn, onError: readAgainIfOutdated })
    }

    const handleCreate = ({ id, password, name }: NewAccountValues) => {
        linkAccount.reset()
        createAccount.mutate({ id, password, name }, { onSuccess: goOn, onError: readAgainIfOutdated })
    }

    useEffect(() => {
        if (shouldReadAgain) router.refresh()
    }, [router, shouldReadAgain])

    return (
        <PageFrame title={t('pages.route.connect.title')} description={t('pages.route.connect.description')}>
            {isSameViewer ? (
                <>
                    <ConnectIdentitySection
                        title={t('browse.auth.connect.identitySection')}
                        name={hub.name}
                        email={hub.email}
                        signOutLabel={t('common.shell.signOut')}
                        isSigningOut={isLeaving}
                        isLocked={isCreating || isLinking}
                        onSignOut={() => signOut.mutate()}
                    />
                    {account ? (
                        <ConnectSection
                            title={t('browse.auth.connect.connectedSection')}
                            description={t('browse.auth.connect.connectedDescription', { id: account.id })}>
                            <Button asChild size='lg' className='self-start'>
                                <Link href={HOME_PATH}>{t('browse.auth.connect.continue')}</Link>
                            </Button>
                        </ConnectSection>
                    ) : (
                        <>
                            <ConnectSection title={t('browse.auth.connect.linkSection')} description={t('browse.auth.connect.linkDescription')}>
                                <AccountLoginForm
                                    submitLabel={t('browse.auth.connect.linkSubmit')}
                                    pendingLabel={t('browse.auth.connect.linking')}
                                    failureTitle={t('browse.auth.connect.linkFailed')}
                                    errorMessage={linkAccount.error && getRequestMessage(linkAccount.error)}
                                    isPending={isLinking}
                                    isLocked={isCreating || isLeaving}
                                    onSubmit={handleLink}
                                />
                            </ConnectSection>
                            <ConnectSection title={t('browse.auth.connect.createSection')} description={t('browse.auth.connect.createDescription')}>
                                <NewAccountForm
                                    hasEmail={false}
                                    defaultName={[...hub.name.trim()].slice(0, DISPLAY_NAME_MAX_LENGTH).join('')}
                                    submitLabel={t('browse.auth.connect.createSubmit')}
                                    errorMessage={createAccount.error && getRequestMessage(createAccount.error)}
                                    isPending={isCreating}
                                    isLocked={isLinking || isLeaving}
                                    onSubmit={handleCreate}
                                />
                            </ConnectSection>
                        </>
                    )}
                </>
            ) : null}
        </PageFrame>
    )
}
