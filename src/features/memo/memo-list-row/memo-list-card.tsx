'use client'

import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { DigestCounts } from '@features/memo/memo-list-row/memo-digest'
import type { RowChoice } from '@features/memo/memo-list-row/memo-list-row'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { usePageDrag } from '@features/memo/page-drag/use-page-drag'
import { PageMark } from '@features/memo/page-icon/page-mark'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

type MemoListCardProps = {
    page: MemoPage
    href: string | null
    title: string
    preview: string
    time: string
    today: string
    isSelected: boolean
    /** Somebody else has changed it since the user last had it open. */
    hasNews: boolean
    menuActions: readonly MemoAction[]
    /** Takes the place of opening while cards are chosen. */
    choice?: RowChoice
    /** What the mouse takes along with the card. */
    movedIds: readonly string[]
}

const PICTURE_PX = 320
const CARD_CLASS = 'flex min-w-0 flex-1 flex-col outline-none'

const findPicture = ({ cover, digest }: MemoPage) => digest?.imageId ?? (cover?.type === 'file' ? cover.fileId : null)

/** One memo as a card: its first picture, or how its text begins, over its name. */
export const MemoListCard: FC<MemoListCardProps> = ({
    page,
    href,
    title,
    preview,
    time,
    today,
    isSelected,
    hasNews,
    menuActions,
    choice,
    movedIds,
}) => {
    const t = useTranslations('memo')
    const { setNodeRef, listeners, isDragged } = usePageDrag({ pageId: page.id, movedIds, isTarget: false })
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const pictureId = findPicture(page)
    const { info, thumbnail, url } = useMemoFile(pictureId ?? '', pictureId !== null && hasBeenSeen)
    const source = thumbnail ?? (info?.kind === 'image' ? url : null)

    const content = (
        <>
            <span ref={ref} data-slot='memo-picture' className='relative block h-24 shrink-0 overflow-hidden border-b border-border bg-muted/30'>
                {source === null ? (
                    <span className='line-clamp-4 px-3 pt-2.5 text-2xs leading-relaxed wrap-anywhere text-muted-foreground'>{preview}</span>
                ) : (
                    <Image
                        src={source}
                        alt=''
                        width={PICTURE_PX}
                        height={PICTURE_PX}
                        unoptimized
                        draggable={false}
                        className='size-full object-cover'
                    />
                )}
            </span>
            <span className='flex min-w-0 flex-col gap-1 px-3 py-2.5'>
                <span className='flex min-w-0 items-center gap-1.5'>
                    {hasNews ? (
                        <span data-slot='news-dot' className='size-1.5 shrink-0 bg-signal'>
                            <span className='sr-only'>{t('hasNews')}</span>
                        </span>
                    ) : null}
                    <PageMark page={page} />
                    {page.encryption === null ? null : <Lock aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' />}
                    <span className='min-w-0 truncate text-xs leading-normal font-medium'>{title}</span>
                </span>
                <span className='flex min-w-0 items-center justify-between gap-2'>
                    <MemoTime value={time} today={today} />
                    {page.digest === null ? null : (
                        <span className='flex items-center gap-2 overflow-hidden'>
                            <DigestCounts digest={{ ...page.digest, fileCount: 0 }} />
                        </span>
                    )}
                </span>
            </span>
        </>
    )

    const renderCard = () => {
        if (choice !== undefined)
            return (
                <label className={cn(CARD_CLASS, 'relative cursor-pointer select-none hover:bg-muted/60', choice.isChosen && 'bg-foreground/8')}>
                    <Checkbox
                        aria-label={t('choice.row', { name: title })}
                        checked={choice.isChosen}
                        onClick={({ shiftKey }) => choice.onToggle(shiftKey)}
                        className='absolute end-2 top-2 z-10 bg-card'
                    />
                    {content}
                </label>
            )
        if (href === null) return <div className={CARD_CLASS}>{content}</div>
        return (
            <MemoLink
                href={href}
                draggable={false}
                aria-current={isSelected ? 'page' : undefined}
                className={cn(
                    CARD_CLASS,
                    'transition-colors [-webkit-touch-callout:none] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                    isSelected ? 'bg-foreground/8' : 'hover:bg-muted/60',
                )}>
                {content}
            </MemoLink>
        )
    }

    return (
        <ActionContextMenu actions={choice === undefined ? menuActions : []}>
            <li
                ref={setNodeRef}
                {...listeners}
                data-slot='memo-list-card'
                className={cn('flex min-w-0 border-e border-b border-border bg-card', isDragged && 'opacity-40')}>
                {renderCard()}
            </li>
        </ActionContextMenu>
    )
}
