import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { SiteSettings } from '@entities/site-settings/site-settings'
import { LogInfoCollapsible } from '@features/blog/log/log-info-collapsible.client'
import { SITE_TRACK } from '@shared/constants/site-track'
import { LogProfileBanner } from '@widgets/blog/log/log-profile-banner'
import { LogProfileFacts } from '@widgets/blog/log/log-profile-facts'
import { LogProfileIdentity } from '@widgets/blog/log/log-profile-identity'
import { LogProfileInfo } from '@widgets/blog/log/log-profile-info'
import { buildLogProfileInfoItems } from '@widgets/blog/log/log-profile-info-items'

export type LogProfileProps = { siteSettings: Pick<SiteSettings, 'profile' | 'githubHref'> }

export const LogProfile: FC<LogProfileProps> = ({ siteSettings }) => {
    const { name, logBio } = siteSettings.profile
    const items = buildLogProfileInfoItems(siteSettings)

    return (
        <section aria-label='로그 작성자 프로필' data-slot='log-profile' className='shrink-0 border-b border-border bg-card'>
            <div data-slot='log-profile-compact' className='flex flex-col md:hidden'>
                <LogProfileIdentity name={name} bio={logBio} />
                <LogInfoCollapsible label='프로필 정보'>
                    <div className='border-t border-border'>
                        <LogProfileInfo items={items} />
                    </div>
                </LogInfoCollapsible>
            </div>
            <div data-slot='log-profile-full' className='hidden flex-col md:flex'>
                <LogProfileBanner />
                <div className='flex min-h-[calc(4rem-1px)] items-stretch'>
                    <LogProfileIdentity name={name} bio={logBio} className={cn('shrink-0 border-e border-border', SITE_TRACK.RAIL)} />
                    <LogProfileFacts items={items} className='flex-1' />
                </div>
            </div>
        </section>
    )
}
