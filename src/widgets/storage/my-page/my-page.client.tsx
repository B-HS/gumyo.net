'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent } from 'react'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { sessionQueryOptions, useViewer } from '@entities/auth/session.query'
import type { SessionUser } from '@entities/auth/session.schema'
import { ProfileForm } from '@features/storage/profile-form/profile-form'
import { PageBar } from '@shared/ui/page-bar'
import { UserIdentity } from '@shared/ui/user-identity'
import { KindUsageSection } from '@widgets/storage/my-page/kind-usage-section'
import { useSaveProfile } from '@widgets/storage/my-page/use-save-profile'
import { useGoToLogin } from '@widgets/storage/workspace-data/use-go-to-login'

export type MyPageProps = { initialUser: SessionUser }

export const MyPage: FC<MyPageProps> = ({ initialUser }) => {
    const t = useTranslations()
    const { user: viewer } = useViewer()
    const { data: session } = useQuery(sessionQueryOptions())
    const goToLogin = useEffectEvent(useGoToLogin())
    const saveProfile = useSaveProfile()

    const { id, name, email, image } = viewer ?? initialUser
    const isSignedOut = session === null

    useEffect(() => {
        if (isSignedOut) goToLogin()
    }, [isSignedOut])

    return (
        <>
            <main className='flex min-w-0 flex-1 flex-col md:h-viewport-body md:flex-none'>
                <PageBar title={t('myPage')} eyebrow='ACCOUNT' />
                <ProfileForm key={id} name={name} email={email} onSave={saveProfile}>
                    <div className='flex min-h-16 min-w-0 items-center border-b border-border bg-card px-3.5 py-2.5'>
                        <UserIdentity
                            name={name}
                            avatarUrl={image ?? null}
                            size={40}
                            title={<h2 className='text-sm leading-normal font-semibold'>{name}</h2>}
                            description={<p className='wrap-anywhere'>{email}</p>}
                        />
                    </div>
                    <KindUsageSection userId={id} />
                </ProfileForm>
            </main>
            <GoToTopRail className='md:hidden' />
        </>
    )
}
