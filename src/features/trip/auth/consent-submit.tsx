import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'

export type ConsentSubmitProps = {
    label: string
    /** The server error. It is hidden while `isPending`, so the same message is announced again when it returns. */
    errorMessage: string | null
    isPending: boolean
}

export const ConsentSubmit: FC<ConsentSubmitProps> = ({ label, errorMessage, isPending }) => {
    const t = useTranslations('auth.welcome')

    return (
        <>
            {errorMessage === null || isPending ? null : (
                <ActionAlert variant='destructive' icon={<TriangleAlert />} description={errorMessage} className='px-4 py-3.5' />
            )}
            <BusyButton type='submit' size='lg' isBusy={isPending} busyLabel={t('submitting')}>
                {label}
            </BusyButton>
        </>
    )
}
