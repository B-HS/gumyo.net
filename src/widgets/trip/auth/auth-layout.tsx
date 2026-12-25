import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, ReactNode } from 'react'
import { LoginLayout } from '@features/auth/login-layout'
import { SITES } from '@shared/constants/site'

export type AuthLayoutProps = PropsWithChildren<{ title: string; description: string; footer: ReactNode }>

const EYEBROW = 'AUTH'
const FEATURES = ['itinerary', 'booking', 'info', 'share', 'sync', 'print'] as const

/** Frame of the login, sign-up and mail verification pages. */
export const AuthLayout: FC<AuthLayoutProps> = ({ title, description, footer, children }) => {
    const t = useTranslations()

    return (
        <LoginLayout
            variant='form'
            eyebrow={EYEBROW}
            accountLabel={SITES.trip.name}
            title={title}
            description={description}
            featureTitle={t('auth.login.featuresTitle')}
            features={FEATURES.map((key) => ({
                title: t(`intro.features.items.${key}.title`),
                description: t(`intro.features.items.${key}.description`),
            }))}>
            <div className='flex w-full max-w-md flex-col gap-4'>
                {children}
                <p className='text-xs leading-5 text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline'>{footer}</p>
            </div>
        </LoginLayout>
    )
}
