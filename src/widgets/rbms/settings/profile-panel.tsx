'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { accountQueryOptions } from '@entities/rbms/account/account.query-options'
import { useSignOut } from '@entities/rbms/auth/auth.query'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { Link, useRouter } from '@shared/i18n/navigation'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { ADMIN_AI_PATH, ADMIN_BUILDS_PATH, LOGIN_PATH } from '@shared/rbms/constants/route'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { BarButton } from '@shared/ui/bar-button'
import { FactList } from '@shared/ui/fact-list'
import { requestLeave } from '@shared/ui/request-leave'
import { Section } from '@shared/ui/section'

type ProfilePanelProps = { user: SessionUser }

const MISSING = '—'

/** The name is the one of the game account, which the rankings show. A user of the hub may have another name there. */
export const ProfilePanel: FC<ProfilePanelProps> = ({ user }) => {
    const t = useTranslations('settings.profilePanel')
    const router = useRouter()
    const runSignOut = useSingleFlight()
    const { data: connection } = useQuery(accountQueryOptions())
    const { mutateAsync: signOut, isPending: isSigningOut } = useSignOut(() => {
        toast.success(t('signedOut'))
        router.replace(LOGIN_PATH)
        router.refresh()
    })

    return (
        <Section
            title={t('title')}
            end={
                <>
                    {isAdminRole(user.role) && (
                        <>
                            <BarButton label={t('builds')} href={ADMIN_BUILDS_PATH} linkComponent={Link} />
                            <BarButton label={t('aiLimits')} href={ADMIN_AI_PATH} linkComponent={Link} />
                        </>
                    )}
                    <BarButton label={t('signOut')} isBusy={isSigningOut} onClick={() => requestLeave(() => runSignOut(signOut))} />
                </>
            }
            foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            <FactList
                items={[
                    { id: 'player-id', label: t('playerId'), value: user.loginId ?? MISSING, isMono: true },
                    { id: 'name', label: t('displayName'), value: connection?.account?.name ?? user.name },
                    { id: 'email', label: t('email'), value: user.email ?? MISSING },
                    { id: 'role', label: t('role'), value: <Badge variant='outline'>{user.role}</Badge>, isControl: true },
                ]}
            />
        </Section>
    )
}
