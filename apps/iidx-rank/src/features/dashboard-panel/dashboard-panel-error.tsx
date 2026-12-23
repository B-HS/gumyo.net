import type { FC } from 'react'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'

type DashboardPanelErrorProps = {
    message: string
    isRetrying: boolean
    onRetry: () => void
}

export const DashboardPanelError: FC<DashboardPanelErrorProps> = ({ message, isRetrying, onRetry }) => {
    const t = useTranslations('common')

    return (
        <div className='flex min-h-24 min-w-0 flex-1 flex-col items-center justify-center gap-2 p-3 text-center'>
            <TriangleAlert aria-hidden='true' className='size-4 shrink-0 text-destructive' />
            <p role='alert' className='text-xs text-balance text-muted-foreground'>
                {message}
            </p>
            <Button variant='outline' size='xs' disabled={isRetrying} onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    )
}
