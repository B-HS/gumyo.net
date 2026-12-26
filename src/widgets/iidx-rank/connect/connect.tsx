'use client'

import { LogOut } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import type { FC, PropsWithChildren } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { authClient } from '@entities/auth/auth-client'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { useSignOut } from '@entities/auth/use-sign-out'
import { getAccountErrorMessage, isSignedOut, isViewerChanged } from '@entities/iidx-rank/account/account-error'
import type { HubIdentity, LinkedAccount } from '@entities/iidx-rank/account/account.dto'
import { useCreateAccount, useLinkAccount } from '@entities/iidx-rank/account/account.query'
import { PROFILE_NAME_MAX_LENGTH } from '@entities/iidx-rank/profile/profile.dto'
import { PageFrame } from '@features/app-shell/page-frame'
import { LoginForm, type LoginValues } from '@features/auth/login-form'
import { AccountHelp } from '@features/iidx-rank/account-help/account-help'
import { createPasswordSchema } from '@features/iidx-rank/auth/create-password-schema'
import { HubSignInButtons } from '@features/iidx-rank/auth/hub-sign-in-buttons'
import { NewAccountForm } from '@features/iidx-rank/new-account-form/new-account-form'
import { getPathname, Link } from '@shared/i18n/navigation'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { BusyButton } from '@shared/ui/busy-button'
import { Section } from '@shared/ui/section'
import { UserIdentity } from '@shared/ui/user-identity'

type ConnectProps = {
    hub: HubIdentity
    account: LinkedAccount | null
    /** The page to go on to, with its locale prefix. */
    nextPath: string | null
}

const HOME_PATHNAME = '/'
const ACCOUNT_LINKED_CODE = 'ACCOUNT_LINKED'

const SectionBody: FC<PropsWithChildren<{ description: string; descriptionRole?: 'alert' }>> = ({ description, descriptionRole, children }) => (
    <div className='flex w-full max-w-md flex-col gap-4 p-3.5'>
        <Typography variant='muted' role={descriptionRole}>
            {description}
        </Typography>
        {children}
    </div>
)

/**
 * Lets somebody who came from GitHub or Google take over the account that they made with an email address, or begin a new one.
 * With an account it says which one that is. One that holds nothing can still make way for an older one.
 */
export const Connect: FC<ConnectProps> = ({ hub, account, nextPath }) => {
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const createAccount = useCreateAccount(hub.mark)
    const linkAccount = useLinkAccount(hub.mark)
    const { pendingProvider, failure: startFailure, signIn } = useHubSignIn()

    const homePath = getPathname({ href: HOME_PATHNAME, locale })
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: [],
        onSignedOut: () => window.location.replace(homePath),
        onError: () => toast.error(t('auth.signOutError')),
    })

    const isCreating = createAccount.isPending || createAccount.isSuccess
    const isLinking = linkAccount.isPending || linkAccount.isSuccess
    const canLink = account === null || account.isEmpty
    const linkSchema = z.object({
        identifier: z.email({ error: t('auth.emailInvalid') }),
        password: createPasswordSchema({ tooShort: t('auth.passwordTooShort'), tooLong: t('auth.passwordTooLong') }),
    })

    const getErrorText = (error: Error | null) => {
        if (error === null) return null
        const { key, values } = getAccountErrorMessage(error)
        return t(key, values)
    }
    const createError =
        getApiErrorCode(createAccount.error) === ACCOUNT_LINKED_CODE ? t('account.errors.ALREADY_CREATED') : getErrorText(createAccount.error)

    const reloadIfViewerChanged = (error: Error) => {
        if (isViewerChanged(error)) router.refresh()
    }

    const goOn = () => window.location.replace(nextPath ?? homePath)

    const handleLink = ({ identifier, password }: LoginValues) => {
        createAccount.reset()
        linkAccount.mutate({ email: identifier, password }, { onSuccess: goOn, onError: reloadIfViewerChanged })
    }

    const handleCreate = (name: string) => {
        linkAccount.reset()
        createAccount.mutate(name, { onSuccess: goOn, onError: reloadIfViewerChanged })
    }

    if (isSignedOut(createAccount.error) || isSignedOut(linkAccount.error))
        return (
            <PageFrame title={t('account.title')} description={t('account.description')}>
                <Section title={t('account.recentSignInTitle')}>
                    <SectionBody descriptionRole='alert' description={t('account.errors.AUTH_REQUIRED')}>
                        <HubSignInButtons
                            messageKey='auth.socialContinue'
                            pendingProvider={pendingProvider}
                            failure={startFailure}
                            onSignIn={(provider) => void signIn({ provider, nextPath: nextPath ?? homePath })}
                        />
                    </SectionBody>
                </Section>
            </PageFrame>
        )

    return (
        <PageFrame title={t('account.title')} description={t('account.description')}>
            <Section title={t('account.identitySection')}>
                <div className='flex flex-wrap items-center justify-between gap-3 p-3.5'>
                    <UserIdentity name={hub.name} avatarUrl={null} description={hub.email} />
                    <BusyButton
                        type='button'
                        variant='outline'
                        isBusy={isSigningOut}
                        busyLabel={t('navigation.signOut')}
                        icon={<LogOut aria-hidden='true' />}
                        disabled={isCreating || isLinking}
                        onClick={signOut}>
                        {t('navigation.signOut')}
                    </BusyButton>
                </div>
            </Section>
            {account ? (
                <Section title={t('account.connectedSection')}>
                    <SectionBody description={t('account.connectedDescription', { handle: account.handle })}>
                        <Button asChild size='lg' className='self-start'>
                            <Link href={HOME_PATHNAME}>{t('account.continue')}</Link>
                        </Button>
                    </SectionBody>
                </Section>
            ) : null}
            {canLink ? (
                <Section title={t('account.linkSection')}>
                    <SectionBody description={t(account ? 'account.replaceDescription' : 'account.linkDescription')}>
                        <LoginForm
                            key={hub.mark}
                            schema={linkSchema}
                            identifierType='email'
                            labels={{
                                identifier: t('auth.emailLabel'),
                                password: t('auth.passwordLabel'),
                                showPassword: t('auth.showPassword'),
                                hidePassword: t('auth.hidePassword'),
                                submit: t('account.linkSubmit'),
                                submitting: t('account.linking'),
                                signInFailed: t('account.linkFailed'),
                            }}
                            errorMessage={getErrorText(linkAccount.error)}
                            isPending={isLinking}
                            isLocked={isCreating || isSigningOut}
                            onSubmit={handleLink}
                        />
                    </SectionBody>
                </Section>
            ) : null}
            {account ? null : (
                <Section title={t('account.createSection')}>
                    <SectionBody description={t('account.createDescription')}>
                        <NewAccountForm
                            key={hub.mark}
                            defaultName={[...hub.name.trim()].slice(0, PROFILE_NAME_MAX_LENGTH).join('')}
                            errorMessage={createError}
                            isPending={isCreating}
                            isLocked={isLinking || isSigningOut}
                            onSubmit={handleCreate}
                        />
                    </SectionBody>
                </Section>
            )}
            <AccountHelp messageKey='help' className='p-3.5' />
        </PageFrame>
    )
}
