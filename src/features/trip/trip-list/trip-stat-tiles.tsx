'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { AnimatedNumber } from '@shared/trip/ui/animated-number'
import { FactTiles } from '@shared/ui/fact-tiles'

export type TripStatTile = { id: string; label: string; value: number }

export type TripStatTilesProps = { tiles: readonly TripStatTile[]; className?: string }

export const TripStatTiles: FC<TripStatTilesProps> = ({ tiles, className }) => (
    <FactTiles
        size='key'
        className={cn('grid-cols-2 bg-seam', className)}
        items={tiles.map(({ id, label, value }) => ({ id, label, value: <AnimatedNumber value={value} />, isMuted: value === 0 }))}
    />
)
