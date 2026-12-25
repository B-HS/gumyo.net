import { ExternalLink } from 'lucide-react'
import type { FC } from 'react'
import { UserCard } from '@sharpening/core/components/user-card'
import { cn } from '@sharpening/core/lib/cn'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { toLinkItem } from '@features/blog/site-link/to-link-item'
import { OWNER_AVATAR_SRC } from '@shared/blog/constants/owner'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'

type OwnerCardProps = { className?: string }

export const OwnerCard: FC<OwnerCardProps> = async ({ className }) => {
    const { profile, about } = await getSiteSettings()

    return (
        <div data-slot='owner-card' className={cn('flex flex-col bg-card', className)}>
            <UserCard
                name={profile.name}
                handle={profile.handle}
                roleLabel={profile.roleLabel}
                bio={profile.tagline}
                avatarSrc={OWNER_AVATAR_SRC}
                className='border-0'
            />
            {about.length > 0 ? (
                <RowList label={`${profile.name} 링크`} hasClosingLine={false} className='border-t border-border'>
                    {about.map(toLinkItem).map(({ id, label, href, icon, isExternal }) => (
                        <ListRow
                            key={id}
                            href={href}
                            isExternal={isExternal}
                            leading={<span className='flex text-muted-foreground [&_svg]:size-3.5'>{icon}</span>}
                            title={label}
                            trailing={
                                <>
                                    <span className='font-mono'>{formatLinkHost(href)}</span>
                                    {isExternal ? <ExternalLink aria-hidden='true' className='size-3' /> : null}
                                </>
                            }
                        />
                    ))}
                </RowList>
            ) : null}
        </div>
    )
}
