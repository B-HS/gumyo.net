'use client'

import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { CellButton } from '@/shared/ui/cell-button'
import { Kbd } from '@sharpening/core/components/kbd'

const SAVE_SHORTCUT_HINT = '⌘S'

type EditorSaveBarProps = {
    isDirty: boolean
    isPending: boolean
    onReset: () => void
    hint?: string
}

export const EditorSaveBar: FC<EditorSaveBarProps> = ({ isDirty, isPending, onReset, hint }) => {
    const t = useTranslations('tripEditor')
    const tActions = useTranslations('common.actions')
    return (
        <div className='sticky bottom-0 z-10 flex min-h-header items-stretch justify-between gap-px bg-seam shadow-[0_-1px_0_0_var(--seam)]'>
            <p className='flex min-w-0 flex-1 items-center gap-2 bg-background px-3 text-xs text-muted-foreground'>
                <Kbd>{SAVE_SHORTCUT_HINT}</Kbd>
                {hint ?? t('saveHint')}
            </p>
            <div className='flex items-stretch gap-px bg-seam'>
                <CellButton type='button' disabled={!isDirty || isPending} onClick={onReset}>
                    {t('undo')}
                </CellButton>
                <CellButton type='submit' tone='primary' disabled={!isDirty || isPending}>
                    {isPending ? tActions('saving') : tActions('save')}
                </CellButton>
            </div>
        </div>
    )
}
