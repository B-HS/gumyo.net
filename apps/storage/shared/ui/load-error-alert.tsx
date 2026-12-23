import type { FC } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { Alert, AlertDescription, AlertTitle } from '@sharpening/core/components/alert'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@shared/util/utils'

type LoadErrorAlertProps = {
    title: string
    description?: string
    retryLabel: string
    loadingLabel: string
    onRetry: () => void
    isRetrying?: boolean
    className?: string
}

const LoadErrorAlert: FC<LoadErrorAlertProps> = ({ title, description, retryLabel, loadingLabel, onRetry, isRetrying = false, className }) => (
    <div className={cn('p-3', className)}>
        <Alert variant='destructive'>
            <AlertTitle>
                <WarningCircleIcon aria-hidden='true' />
                {title}
            </AlertTitle>
            {description && <AlertDescription>{description}</AlertDescription>}
            <div className='mt-1.5'>
                <Button type='button' variant='outline' size='sm' onClick={onRetry} disabled={isRetrying}>
                    {isRetrying && <Spinner label={loadingLabel} className='size-3.5' />}
                    {retryLabel}
                </Button>
            </div>
        </Alert>
    </div>
)

export { LoadErrorAlert }
