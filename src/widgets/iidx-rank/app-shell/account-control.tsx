'use client'

import { CircleUserRound, UserRoundPen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import { useMyProfile } from '@entities/iidx-rank/profile/profile.query'
import { AccountMenu } from '@features/account-menu/account-menu'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { LoginCell } from '@features/site-header/login-cell'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { Link } from '@shared/i18n/navigation'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'

type ShellViewer = { id: string; name: string; email: string }
type AccountControlProps = { initialViewer: ShellViewer | null | undefined }

const SETTINGS_PATHNAME = '/settings'

/**
 * Account cell of the sidebar. While the session cannot be read, the user that the server read stays.
 * @param props - `initialViewer` is `undefined` when the server could not read the session either
 */
export const AccountControl: FC<AccountControlProps> = ({ initialViewer }) => {
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false)

    const t = useTranslations()
    const { isCollapsed } = useAppSidebar()
    const identityTransition = useIdentityTransition()
    const { data: session, error, isPending: isSessionPending } = authClient.useSession()

    const hasSessionError = error !== null && error.status !== HTTP_STATUS.UNAUTHORIZED
    const viewer = (hasSessionError ? initialViewer : session?.user) ?? null
    const isLoading = isSessionPending || identityTransition.isPending

    const { data: myProfile } = useMyProfile(viewer !== null && !isLoading)
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: [],
        onSignedOut: () => {
            identityTransition.begin(viewer?.id ?? null)
            toast.success(t('navigation.signedOut'))
        },
        onError: () => toast.error(t('auth.signOutError')),
    })

    const viewerProfile = myProfile && myProfile.userId === viewer?.id ? myProfile : null
    const myPageLabel = (
        <>
            <CircleUserRound aria-hidden='true' />
            {t('navigation.myPage')}
        </>
    )

    return (
        <>
            {viewer && !isLoading ? (
                <AccountMenu
                    variant='sidebar'
                    user={{ name: viewer.name, email: viewer.email, avatarUrl: viewerProfile?.avatarUrl ?? null }}
                    labels={{ trigger: t.raw('navigation.accountMenu'), signOut: t('navigation.signOut') }}
                    isCollapsed={isCollapsed}
                    isSigningOut={isSigningOut}
                    onSignOut={signOut}>
                    {viewerProfile ? (
                        <DropdownMenuItem asChild>
                            <Link href={getProfilePathname(viewerProfile.handle)}>{myPageLabel}</Link>
                        </DropdownMenuItem>
                    ) : (
                        <DropdownMenuItem disabled>{myPageLabel}</DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                        <Link href={SETTINGS_PATHNAME}>
                            <UserRoundPen aria-hidden='true' />
                            {t('navigation.profileSettings')}
                        </Link>
                    </DropdownMenuItem>
                </AccountMenu>
            ) : (
                <LoginCell
                    variant='sidebar'
                    isCollapsed={isCollapsed}
                    isPending={isLoading}
                    label={t('navigation.signIn')}
                    pendingLabel={t('auth.loadingSession')}
                    onClick={() => setIsAuthDialogOpen(true)}
                />
            )}
            <AuthDialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen} />
        </>
    )
}
