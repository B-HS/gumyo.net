'use client'

import { Toolbar } from 'radix-ui'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { BarLine } from '@shared/ui/bar-button'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'

export type EditorToolbarButtonProps = Omit<BarIconButtonProps, 'text' | 'line' | 'href' | 'linkComponent'> & { text?: string; line?: BarLine }

const TEXT_CELL_CLASS = 'w-10 text-2xs sm:w-auto sm:min-w-20 sm:px-2.5'

export const EditorToolbarButton: FC<EditorToolbarButtonProps> = ({
    text,
    line = 'end',
    tooltipSide = 'top',
    isWide = false,
    hint,
    hasTooltip = text === undefined || hint !== undefined,
    disabled,
    className,
    ...props
}) => (
    <Toolbar.Button asChild disabled={disabled}>
        <BarIconButton
            data-slot='editor-toolbar-button'
            text={text === undefined ? undefined : <span className='max-sm:hidden'>{text}</span>}
            hint={hint}
            line={line}
            isWide={isWide}
            tooltipSide={tooltipSide}
            hasTooltip={hasTooltip}
            className={cn(!isWide && 'w-9', text !== undefined && TEXT_CELL_CLASS, className)}
            {...props}
        />
    </Toolbar.Button>
)
