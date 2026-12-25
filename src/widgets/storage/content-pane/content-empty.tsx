'use client'

import { FolderOpen, SearchX } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { Button } from '@sharpening/core/components/button'
import { EmptyState } from '@shared/ui/empty-state'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

type ContentEmptyProps = {
    hasFilter: boolean
    nextFocusRef: RefObject<HTMLElement | null>
    onClearFilter: () => void
}

export const ContentEmpty: FC<ContentEmptyProps> = ({ hasFilter, nextFocusRef, onClearFilter }) => {
    const t = useTranslations()
    const clearButtonRef = useFocusHandoff(() => () => nextFocusRef.current)

    if (!hasFilter) return <EmptyState icon={<FolderOpen />} title={t('emptyFolder')} description={t('emptyFolderHint')} />

    return (
        <EmptyState
            icon={<SearchX />}
            title={t('emptyFilterTitle')}
            description={t('emptyFilterHint')}
            action={
                <Button ref={clearButtonRef} type='button' variant='outline' onClick={onClearFilter}>
                    {t('clearFilter')}
                </Button>
            }
        />
    )
}
