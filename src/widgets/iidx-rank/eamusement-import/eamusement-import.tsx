'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { ExtensionStoreLink } from '@features/iidx-rank/extension-store-link/extension-store-link'
import { Section } from '@shared/ui/section'
import { EamusementImportLatest } from '@widgets/iidx-rank/eamusement-import/eamusement-import-latest'
import { EamusementImportUpload } from '@widgets/iidx-rank/eamusement-import/eamusement-import-upload'

export type EamusementImportProps = {
    viewerId: string
}

export const EamusementImport: FC<EamusementImportProps> = ({ viewerId }) => {
    const t = useTranslations('settings')
    const tExtension = useTranslations('extension')

    return (
        <Section title={t('eamusementSection')}>
            <p className='border-b border-border px-3.5 py-2.5 text-2xs leading-4 text-muted-foreground'>{t('eamusementSectionDescription')}</p>
            <div className='grid min-w-0 gap-5 p-3.5'>
                <section className='grid max-w-xl min-w-0 gap-2'>
                    <Typography asChild variant='micro'>
                        <h3>{t('eamusementExtensionTitle')}</h3>
                    </Typography>
                    <Typography variant='muted'>{t('eamusementExtensionNotice')}</Typography>
                    <Button asChild variant='outline' size='sm' className='justify-self-start'>
                        <ExtensionStoreLink>{tExtension('storeInstall')}</ExtensionStoreLink>
                    </Button>
                    <Typography variant='muted'>{tExtension('browserHint')}</Typography>
                </section>
                <EamusementImportLatest />
                <EamusementImportUpload viewerId={viewerId} />
            </div>
        </Section>
    )
}
