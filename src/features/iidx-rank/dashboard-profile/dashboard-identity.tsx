import { Globe, Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { Profile } from '@entities/iidx-rank/profile/profile.dto'
import { UserIdentity } from '@shared/ui/user-identity'

export type DashboardIdentityProps = Pick<Profile, 'name' | 'handle' | 'avatarUrl' | 'isPublic'> & {
    counts: Pick<Profile, 'followerCount' | 'followingCount'> | null
}

const COUNT_SEPARATOR = ' · '

export const DashboardIdentity: FC<DashboardIdentityProps> = ({ name, handle, avatarUrl, isPublic, counts }) => {
    const t = useTranslations()
    const countTexts = counts
        ? [t('profile.followerCount', { count: counts.followerCount }), t('home.followingCount', { count: counts.followingCount })]
        : []

    return (
        <UserIdentity
            name={name}
            avatarUrl={avatarUrl}
            size={40}
            className='h-14 shrink-0 border-b border-border px-3.5'
            badge={
                <Badge variant='outline'>
                    {isPublic ? <Globe aria-hidden='true' /> : <Lock aria-hidden='true' />}
                    {isPublic ? t('home.profilePublic') : t('profile.privateBadge')}
                </Badge>
            }
            description={<p className='truncate leading-normal'>{[`@${handle}`, ...countTexts].join(COUNT_SEPARATOR)}</p>}
        />
    )
}
