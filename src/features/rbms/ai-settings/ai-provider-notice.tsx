import { ShieldCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Alert, AlertDescription } from '@sharpening/core/components/alert'

export const AiProviderNotice: FC = () => {
    const t = useTranslations('pages.ai.providerNotice')

    return (
        <Alert role='note'>
            <p className='flex items-center gap-1.5 text-xs leading-4 font-semibold text-foreground'>
                <ShieldCheck aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                {t('title')}
            </p>
            <AlertDescription>{t('storage')}</AlertDescription>
            <AlertDescription>{t('billing')}</AlertDescription>
        </Alert>
    )
}
