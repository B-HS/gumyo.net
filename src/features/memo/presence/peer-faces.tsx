import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import type { ShownPeer } from '@features/memo/presence/use-peers'
import { UserAvatar } from '@shared/ui/user-avatar'

type PeerFacesProps = { peers: readonly ShownPeer[]; className?: string }

const SHOWN_COUNT = 3

/** Who else is on the page now. Somebody with several devices stands there once. */
export const PeerFaces: FC<PeerFacesProps> = ({ peers, className }) => {
    const t = useTranslations('memo.presence')
    const people = peers.filter(({ userId }, index) => peers.findIndex((peer) => peer.userId === userId) === index)
    if (people.length === 0) return null

    const names = people.map(({ name }) => name).join(', ')
    const hiddenCount = people.length - SHOWN_COUNT

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div data-slot='peer-faces' role='img' aria-label={t('here', { names })} className={className}>
                    {people.slice(0, SHOWN_COUNT).map(({ userId, name, image, tone }) => (
                        <span key={userId} data-peer-tone={tone} className='border-b-2 border-(--memo-peer)'>
                            <UserAvatar name={name} avatarUrl={image} size={24} />
                        </span>
                    ))}
                    {hiddenCount > 0 ? <span className='font-mono text-2xs text-muted-foreground tabular-nums'>+{hiddenCount}</span> : null}
                </div>
            </TooltipTrigger>
            <TooltipContent>{t('here', { names })}</TooltipContent>
        </Tooltip>
    )
}
