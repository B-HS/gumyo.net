'use client'

import { CircleAlert, CircleCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import type { DeleteProgress } from '@features/storage/store/storage-store'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { RatioText } from '@shared/ui/ratio-text'

export type DeleteProgressRowProps = { progress: DeleteProgress }

export const DeleteProgressRow: FC<DeleteProgressRowProps> = ({ progress: { current, total, failed } }) => {
    const t = useTranslations()
    const isDone = current >= total

    const renderIcon = () => {
        if (!isDone) return <Spinner aria-hidden='true' className='size-3.5 shrink-0' />
        if (failed > 0) return <CircleAlert aria-hidden='true' className='size-3.5 shrink-0 text-destructive' />
        return <CircleCheck aria-hidden='true' className='size-3.5 shrink-0 text-success' />
    }

    const renderResult = () => (failed > 0 ? t('deletePartialFail', { failed, total }) : t('deleteSuccess'))

    return (
        <div className='flex h-9 shrink-0 items-center gap-2.5 border-b border-border bg-card px-3.5'>
            {renderIcon()}
            <p role='status' className='flex min-w-0 flex-1 items-center gap-2.5 text-xs leading-normal'>
                <span className='truncate'>{isDone ? renderResult() : t('deletingLabel')}</span>
                {!isDone && <RatioText value={current} total={total} />}
            </p>
            {!isDone && <LabeledProgress layout='inline' label={t('deleteProgressLabel')} value={current} max={total} />}
        </div>
    )
}
