'use client'

import { HardDrivesIcon, LockIcon, LightningIcon, FolderIcon, MagnifyingGlassIcon, DeviceMobileIcon } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Typography } from '@sharpening/core/components/typography'
import type { TranslationKeys } from '@shared/i18n/type'
import { useT } from '@shared/provider/i18n-provider'

type FeatureDef = {
    icon: Icon
    titleKey: keyof TranslationKeys
    descKey: keyof TranslationKeys
}

const FEATURES = [
    { icon: HardDrivesIcon, titleKey: 'featureUnlimitedTitle', descKey: 'featureUnlimitedDesc' },
    { icon: LockIcon, titleKey: 'featureSecurityTitle', descKey: 'featureSecurityDesc' },
    { icon: LightningIcon, titleKey: 'featureSpeedTitle', descKey: 'featureSpeedDesc' },
    { icon: FolderIcon, titleKey: 'featureFolderTitle', descKey: 'featureFolderDesc' },
    { icon: MagnifyingGlassIcon, titleKey: 'featureSearchTitle', descKey: 'featureSearchDesc' },
    { icon: DeviceMobileIcon, titleKey: 'featureMobileTitle', descKey: 'featureMobileDesc' },
] as const satisfies readonly FeatureDef[]

const FeatureSection = () => {
    const { t } = useT()

    return (
        <section className='border-t border-border bg-background'>
            <div className='flex flex-col gap-1 border-b border-border px-6 py-6'>
                <Typography variant='h2'>{t.featuresSectionTitle}</Typography>
                <p className='text-xs text-muted-foreground'>{t.featuresSectionSubtitle}</p>
            </div>
            <ul className='grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-6'>
                {FEATURES.map((feature) => (
                    <li key={feature.titleKey} className='flex flex-col gap-2 bg-card px-6 py-5'>
                        <feature.icon aria-hidden='true' weight='duotone' className='size-5 text-muted-foreground' />
                        <h3 className='text-sm font-semibold'>{t[feature.titleKey]}</h3>
                        <p className='text-xs leading-relaxed text-muted-foreground'>{t[feature.descKey]}</p>
                    </li>
                ))}
            </ul>
        </section>
    )
}

export { FeatureSection }
