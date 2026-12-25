import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { PageFrame } from '@features/app-shell/page-frame'
import { LoadingRegion } from '@shared/ui/loading-region'
import { SettingsRow } from '@shared/ui/settings-row'

const FIELD_SKELETON_IDS = ['name', 'handle', 'bio'] as const

export const ProfileSettingsSkeleton: FC = () => {
    const t = useTranslations('settings')

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <LoadingRegion label={t('loading')} className='@container/settings'>
                <div className='flex h-9 items-center border-b border-border bg-card px-3.5'>
                    <Skeleton className='h-3 w-24' />
                </div>
                <SettingsRow label={<Skeleton className='h-3 w-16' />}>
                    <Skeleton className='size-11 rounded-[var(--sp-radius-control)]' />
                </SettingsRow>
                {FIELD_SKELETON_IDS.map((id) => (
                    <SettingsRow key={id} label={<Skeleton className='h-3 w-16' />}>
                        <Skeleton className='h-8 w-full' />
                    </SettingsRow>
                ))}
            </LoadingRegion>
        </PageFrame>
    )
}
