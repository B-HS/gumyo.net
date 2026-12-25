import type { FC, PropsWithChildren } from 'react'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getHandoffErrorKey } from '@entities/iidx-rank/eamusement/eamusement-error'
import { IMPORT_MESSAGE_VALUES } from '@shared/iidx-rank/constants/eamusement-display'
import { ActionAlert } from '@shared/ui/action-alert'

type EamusementHandoffFailureProps = PropsWithChildren<{
    code: string
}>

export const EamusementHandoffFailure: FC<EamusementHandoffFailureProps> = ({ code, children }) => {
    const t = useTranslations()

    return (
        <div className='flex min-h-72 flex-1 items-center justify-center bg-background p-4 sm:p-6'>
            <ActionAlert
                variant='destructive'
                icon={<TriangleAlert />}
                headingTag='h2'
                title={t('import.failureTitle')}
                description={t(getHandoffErrorKey(code), IMPORT_MESSAGE_VALUES)}
                actions={children}
                className='mx-auto max-w-md gap-3.5 px-4 py-3.5 @sm:flex-col @sm:items-stretch @sm:justify-start'
            />
        </div>
    )
}
