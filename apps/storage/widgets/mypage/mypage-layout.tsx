'use client'

import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { useAuth } from '@shared/provider/auth-provider'
import { useT } from '@shared/provider/i18n-provider'
import { MyPageLoading } from '@/features/mypage/mypage-loading'
import { ProfileCard } from '@/features/mypage/profile-card'

const MyPageLayout = () => {
    const { user, isLoading } = useAuth()
    const { t } = useT()

    if (isLoading) return <MyPageLoading />

    return (
        <div className='flex flex-1 flex-col bg-background'>
            <div className='flex h-sub-bar shrink-0 items-center border-b border-border px-4'>
                <h1 className='truncate text-sm leading-normal font-semibold'>{t.myPage}</h1>
            </div>
            {user && <ProfileCard key={user.id} />}
            <GoToTopRail />
        </div>
    )
}

export { MyPageLayout }
