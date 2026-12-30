import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { AuthSubmit } from '@features/auth/auth-submit'

export type ConsentSubmitProps = Pick<ComponentProps<typeof AuthSubmit>, 'label' | 'errorMessage' | 'isPending'>

export const ConsentSubmit: FC<ConsentSubmitProps> = (props) => {
    const t = useTranslations('auth.welcome')

    return <AuthSubmit {...props} pendingLabel={t('submitting')} />
}
