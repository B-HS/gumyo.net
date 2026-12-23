'use client'

import type { FC } from 'react'
import { AnimatedNumber } from '@/shared/ui/motion/animated-number'

export type TripStatTile = { label: string; value: number }

type TripStatTilesProps = {
    tiles: TripStatTile[]
}

export const TripStatTiles: FC<TripStatTilesProps> = ({ tiles }) => (
    <div className='grid h-full grid-cols-2 gap-px bg-seam'>
        {tiles.map((tile) => (
            <article key={tile.label} className='flex h-full flex-col items-start justify-between gap-5 bg-card p-3'>
                <p className='text-xs text-muted-foreground'>{tile.label}</p>
                <AnimatedNumber
                    className={tile.value === 0 ? 'text-2xl leading-none font-medium text-muted-foreground' : 'text-2xl leading-none font-medium'}
                    value={tile.value}
                />
            </article>
        ))}
    </div>
)
