'use client'

import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PointerEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'

type BranchToggleProps = {
    /** `null` for a row that has no parts. It leaves the room, so that the titles stand below each other. */
    isOpen: boolean | null
    name: string
    onToggle: () => void
}

const keepFromCell = (event: PointerEvent) => event.stopPropagation()

/** Shows the parts of a row or folds them away. */
export const BranchToggle: FC<BranchToggleProps> = ({ isOpen, name, onToggle }) => {
    const t = useTranslations('memo')
    if (isOpen === null) return <span aria-hidden='true' className='size-4 shrink-0' />

    return (
        <button
            type='button'
            aria-expanded={isOpen}
            aria-label={t('database.partsFold', { name })}
            onPointerDown={keepFromCell}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={onToggle}
            className={cn(
                'relative flex size-4 shrink-0 items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring',
                COARSE_POINTER_TOUCH_TARGET,
            )}>
            <ChevronRight aria-hidden='true' className={cn('size-3.5 transition-transform motion-reduce:transition-none', isOpen && 'rotate-90')} />
        </button>
    )
}
