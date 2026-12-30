'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { formatOrdinal } from '@shared/lib/format-ordinal'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@shared/trip/lib/motion'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const ROW_NUMBER_OFFSET = 1

export type SortableRowProps = PropsWithChildren<{
    id: string
    index: number
    removeLabel?: string
    onRemove?: () => void
    isActive?: boolean
    className?: string
}>

export const SortableRow: FC<SortableRowProps> = ({ id, index, removeLabel, onRemove, isActive = false, className, children }) => {
    const t = useTranslations('tripEditor')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id,
        attributes: { roleDescription: t('reorder.role') },
    })

    return (
        <motion.div
            ref={setNodeRef}
            data-slot='sortable-row'
            className={cn(
                'flex min-w-0 items-stretch border-b border-border last:border-b-0',
                isActive ? 'bg-accent' : 'bg-card',
                isDragging && 'relative z-20 opacity-80',
                className,
            )}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD }}>
            <div className='flex min-w-0 flex-1 items-start gap-2 px-3.5 py-3'>
                <div className='-my-1 flex h-6 shrink-0 items-center gap-1'>
                    <Button
                        ref={setActivatorNodeRef}
                        className='cursor-grab touch-none text-muted-foreground'
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('drag')}
                        {...attributes}
                        {...listeners}>
                        <GripVertical aria-hidden='true' />
                    </Button>
                    <span className='font-mono text-2xs leading-none text-muted-foreground tabular-nums'>
                        {formatOrdinal(index + ROW_NUMBER_OFFSET)}
                    </span>
                </div>
                <div className='min-w-0 flex-1'>{children}</div>
            </div>
            {onRemove !== undefined && removeLabel !== undefined ? (
                <BarIconButton label={removeLabel} className='h-auto shrink-0 hover:text-destructive' onClick={onRemove}>
                    <Trash2 aria-hidden='true' />
                </BarIconButton>
            ) : null}
        </motion.div>
    )
}
