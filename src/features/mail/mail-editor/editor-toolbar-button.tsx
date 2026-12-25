'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'

export type EditorToolbarButtonProps = BarIconButtonProps

export const EditorToolbarButton: FC<EditorToolbarButtonProps> = ({ line = 'end', tooltipSide = 'top', className, ...props }) => (
    <BarIconButton line={line} tooltipSide={tooltipSide} className={cn('w-9 shrink-0', className)} {...props} />
)
