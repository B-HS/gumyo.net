'use client'

import type { FC } from 'react'
import { PopoverAnchor } from '@shared/ui/popover-anchor'

export type PointerAnchor = { x: number; y: number }

export const POINTER_POPOVER_OFFSET_PX = 8

/**
 * Opens the surrounding Sharpening `Popover` at a point of the viewport instead of at an element. Pass `POINTER_POPOVER_OFFSET_PX` as the `sideOffset` of its content.
 */
export const PointerPopoverAnchor: FC<PointerAnchor> = ({ x, y }) => (
    <PopoverAnchor virtualRef={{ current: { getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }) } }} />
)
