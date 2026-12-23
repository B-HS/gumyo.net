'use client'

import type { FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@shared/util/utils'

type BarIconButtonProps = {
    label: string
    icon: ReactNode
    onClick: () => void
    isDisabled?: boolean
    className?: string
}

const BarIconButton: FC<BarIconButtonProps> = ({ label, icon, onClick, isDisabled, className }) => (
    <Tooltip>
        <TooltipTrigger asChild>
            <Button
                type='button'
                variant='ghost'
                size='bar-icon'
                aria-label={label}
                onClick={onClick}
                disabled={isDisabled}
                className={cn('border-s border-border', className)}>
                {icon}
            </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
    </Tooltip>
)

export { BarIconButton }
