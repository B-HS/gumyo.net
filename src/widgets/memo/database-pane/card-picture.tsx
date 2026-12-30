'use client'

import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { type MemoCard, OPTION_COLORS } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

type CardPictureProps = { page: MemoPage; card: MemoCard }

const PICTURE_PX = 320
const PERCENT = 100
const HEIGHT_CLASS = { small: 'h-24', medium: 'h-32', large: 'h-44' } as const satisfies Record<MemoCard['size'], string>

const findFileId = ({ values, cover, digest }: MemoPage, { picture, propertyId }: MemoCard) => {
    if (picture === 'content') return digest?.imageId ?? null
    if (picture === 'cover') return cover?.type === 'file' ? cover.fileId : null
    const value = values[propertyId ?? '']
    return value !== undefined && 'files' in value ? (value.files[0] ?? null) : null
}

/**
 * The picture of a row: its cover, the first one in its text, or the first one in a property. Nothing is read before the card is on the
 * screen. A cover from another site is left out, because the app shows no pictures of others.
 */
export const CardPicture: FC<CardPictureProps> = ({ page, card }) => {
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const fileId = findFileId(page, card)
    const { info, thumbnail, url } = useMemoFile(fileId ?? '', fileId !== null && hasBeenSeen)

    const cover = card.picture === 'cover' ? page.cover : null
    const frameClass = cn('block shrink-0 overflow-hidden border-b border-border', HEIGHT_CLASS[card.size])
    if (cover?.type === 'color') {
        const color = OPTION_COLORS.find((name) => name === cover.color) ?? 'gray'
        return <span className={cn(frameClass, 'opacity-60', OPTION_COLOR_CLASS[color])} />
    }
    if (fileId === null) return null

    const source = card.size === 'large' && info?.kind === 'image' ? (url ?? thumbnail) : (thumbnail ?? url)
    const isShown = info === null || info.kind === 'image' || thumbnail !== null
    const offset = cover?.type === 'file' ? { objectPosition: `50% ${cover.offset * PERCENT}%` } : undefined

    return (
        <span ref={ref} className={cn(frameClass, 'bg-muted/30')}>
            {source === null || !isShown ? null : (
                <Image
                    src={source}
                    alt=''
                    width={PICTURE_PX}
                    height={PICTURE_PX}
                    unoptimized
                    draggable={false}
                    style={offset}
                    className={cn('size-full', card.isFitted ? 'object-contain' : 'object-cover')}
                />
            )}
        </span>
    )
}
