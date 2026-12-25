import { useTranslations } from 'next-intl'
import type { FC } from 'react'

export const FileListHead: FC = () => {
    const t = useTranslations()

    return (
        <div className='sticky top-0 z-10 shrink-0 bg-card'>
            <div className='flex h-8 items-stretch border-b border-border bg-muted/45 text-2xs font-medium text-muted-foreground'>
                <span aria-hidden='true' className='w-10 shrink-0' />
                <span className='flex min-w-0 flex-1 items-center gap-3 pe-3'>
                    <span className='min-w-0 flex-1 truncate ps-7 leading-normal'>{t('columnName')}</span>
                    <span className='w-20 shrink-0 text-end'>{t('columnSize')}</span>
                    <span className='hidden w-28 shrink-0 text-end sm:block'>{t('columnModified')}</span>
                </span>
            </div>
        </div>
    )
}
