import { useId, type FC, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BannerFrame } from '@shared/ui/banner-frame'
import { FactTiles, type FactTile } from '@shared/ui/fact-tiles'
import { PlainText } from '@shared/ui/plain-text'
import { UserAvatar } from '@shared/ui/user-avatar'

export type ProfileHeaderProps = {
    name: string
    handle: string | null
    avatarUrl: string | null
    headingTag: 'h1' | 'h2'
    facts: readonly FactTile[]
    bio?: string | null
    badge?: ReactNode
    banner?: ReactNode
    action?: ReactNode
}

const AVATAR_SIZE = 40
const FACT_CLASS = {
    BASE: '@3xl/profile:min-h-0',
    FIXED: '@5xl/profile:w-bar-cell @5xl/profile:shrink-0 @5xl/profile:border-e @5xl/profile:border-border',
    LAST: 'odd:col-span-2 @5xl/profile:flex-1',
} as const

/**
 * Header of a public profile. Splits by the width of its own column, not of the window. `banner` fills a 128px strip above the band.
 */
export const ProfileHeader: FC<ProfileHeaderProps> = ({ name, handle, avatarUrl, headingTag: HeadingTag, facts, bio, badge, banner, action }) => {
    const nameId = useId()
    const factTiles = facts.map((fact, index) => ({
        ...fact,
        className: cn(FACT_CLASS.BASE, index === facts.length - 1 ? FACT_CLASS.LAST : FACT_CLASS.FIXED, fact.className),
    }))

    return (
        <section data-slot='profile-header' aria-labelledby={nameId} className='@container/profile flex min-w-0 shrink-0 flex-col bg-card'>
            {banner ? <BannerFrame data-slot='profile-banner'>{banner}</BannerFrame> : null}
            <div
                data-slot='profile-band'
                className='grid grid-cols-[minmax(0,1fr)_auto] border-b border-border @3xl/profile:flex @3xl/profile:min-h-16 @3xl/profile:items-stretch'>
                <div
                    data-slot='profile-identity'
                    className='flex min-h-16 min-w-0 items-center gap-3 border-b border-border px-3.5 py-2.5 @3xl/profile:min-h-0 @3xl/profile:w-rail @3xl/profile:shrink-0 @3xl/profile:border-e @3xl/profile:border-b-0'>
                    <UserAvatar name={name} avatarUrl={avatarUrl} size={AVATAR_SIZE} />
                    <div className='flex min-w-0 flex-1 flex-col'>
                        <div className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1'>
                            <HeadingTag id={nameId} className='min-w-0 text-sm leading-5 font-semibold wrap-anywhere'>
                                {name}
                            </HeadingTag>
                            {badge}
                        </div>
                        {handle ? <p className='font-mono text-2xs leading-4 wrap-anywhere text-muted-foreground'>{`@${handle}`}</p> : null}
                    </div>
                </div>
                <FactTiles
                    items={factTiles}
                    className='col-span-2 row-start-2 min-w-0 grid-cols-2 @3xl/profile:flex-1 @5xl/profile:flex @5xl/profile:gap-0 @5xl/profile:bg-card'
                />
                {action ? (
                    <div
                        data-slot='profile-action'
                        className='col-start-2 row-start-1 flex shrink-0 items-center gap-2 border-b border-border pe-3.5 @3xl/profile:border-s @3xl/profile:border-b-0 @3xl/profile:ps-3.5'>
                        {action}
                    </div>
                ) : null}
            </div>
            {bio ? <PlainText className='border-b border-border px-3.5 py-3 text-xs leading-5 text-muted-foreground'>{bio}</PlainText> : null}
        </section>
    )
}
