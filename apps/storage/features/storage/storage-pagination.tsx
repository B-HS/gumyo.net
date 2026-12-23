'use client'

import type { FC } from 'react'
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { useT } from '@shared/provider/i18n-provider'

type StoragePaginationProps = {
    page: number
    totalPages: number
    onPageChange: (page: number) => void
}

const StoragePagination: FC<StoragePaginationProps> = ({ page, totalPages, onPageChange }) => {
    const { t } = useT()

    return (
        <nav aria-label={t.pagination} className='flex h-sub-bar shrink-0 items-stretch border-t border-border bg-background'>
            <p className='flex min-w-0 flex-1 items-center ps-3 font-mono text-2xs text-muted-foreground tabular-nums'>
                {page} / {totalPages}
            </p>
            <Button
                type='button'
                variant='ghost'
                size='bar-icon'
                aria-label={t.previousPage}
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className='border-s border-border'>
                <CaretLeftIcon aria-hidden='true' />
            </Button>
            <Button
                type='button'
                variant='ghost'
                size='bar-icon'
                aria-label={t.nextPage}
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className='border-s border-border'>
                <CaretRightIcon aria-hidden='true' />
            </Button>
        </nav>
    )
}

export { StoragePagination }
