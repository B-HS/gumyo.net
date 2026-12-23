import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC } from 'react'
import { PROFILE_TABS, type ProfileTab } from '@/entities/profile/profile.validate'
import { PROFILE_TAB_PARAM } from '@/shared/constant/community'
import { CellButton } from '@/shared/ui/cell-button'
import { SubBar } from '@/shared/ui/sub-bar'

export type ProfileTabsProps = {
    activeTab: ProfileTab
}

export const ProfileTabs: FC<ProfileTabsProps> = ({ activeTab }) => {
    const t = useTranslations('profile.tabs')

    return (
        <SubBar>
            <nav className='flex items-stretch gap-px bg-seam' aria-label={t('aria')}>
                {PROFILE_TABS.map((tab) => (
                    <CellButton key={tab} asChild>
                        <Link href={`?${PROFILE_TAB_PARAM}=${tab}`} aria-current={tab === activeTab ? 'page' : undefined}>
                            {t(tab)}
                        </Link>
                    </CellButton>
                ))}
            </nav>
        </SubBar>
    )
}
