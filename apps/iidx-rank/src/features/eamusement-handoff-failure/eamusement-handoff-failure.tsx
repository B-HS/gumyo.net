import type { FC, PropsWithChildren } from 'react'
import { useTranslations } from 'next-intl'
import { Empty } from '@sharpening/core/components/empty'
import { getHandoffErrorKey } from '@entities/eamusement/eamusement-error'
import { IMPORT_MESSAGE_VALUES } from '@shared/constants/eamusement-display'

type EamusementHandoffFailureProps = PropsWithChildren<{
    code: string
}>

export const EamusementHandoffFailure: FC<EamusementHandoffFailureProps> = ({ code, children }) => {
    const t = useTranslations()

    return (
        <Empty
            role='alert'
            className='min-h-64 flex-1 bg-transparent'
            title={t('import.failureTitle')}
            description={t(getHandoffErrorKey(code), IMPORT_MESSAGE_VALUES)}
            action={children}
        />
    )
}
