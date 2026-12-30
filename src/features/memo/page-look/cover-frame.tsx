import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { OPTION_COLORS } from '@entities/memo/database/database.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'

type CoverPictureProps = {
    /** `null` until there is an address of the picture. */
    source: string | null
    offset: number
}

const FRAME_CLASS = 'block h-28 w-full shrink-0 overflow-hidden border-b border-border md:h-44'
const PICTURE_PX = { width: 1600, height: 400 } as const
const PERCENT = 100

/** The part of a picture that stands over a memo. */
export const CoverPicture: FC<CoverPictureProps> = ({ source, offset }) => (
    <div data-slot='page-cover' className={cn(FRAME_CLASS, 'bg-muted/30')}>
        {source === null ? null : (
            <Image
                src={source}
                alt=''
                {...PICTURE_PX}
                unoptimized
                draggable={false}
                style={{ objectPosition: `50% ${offset * PERCENT}%` }}
                className='size-full object-cover'
            />
        )}
    </div>
)

/** A color that this app does not know is gray. */
export const CoverColor: FC<{ color: string }> = ({ color }) => (
    <div
        data-slot='page-cover'
        className={cn(FRAME_CLASS, 'opacity-60', OPTION_COLOR_CLASS[OPTION_COLORS.find((name) => name === color) ?? 'gray'])}
    />
)
