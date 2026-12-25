import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export const BoardEditorSkeleton: FC = () => {
    const t = useTranslations('board')

    return (
        <LoadingRegion label={t('editorLoading')} className='flex flex-1 flex-col bg-card'>
            <div className='grid shrink-0 gap-2 border-b border-border p-3.5'>
                <Skeleton className='h-4 w-16' />
                <Skeleton className='h-9 w-full' />
            </div>
            <div className='h-9 shrink-0 border-b border-border bg-muted/30' />
            <div className='min-h-96 flex-1 bg-background' />
            <div className='h-sub-bar shrink-0 border-t border-border' />
        </LoadingRegion>
    )
}
