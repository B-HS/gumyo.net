'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { Laptop, type LucideIcon, Smartphone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { appBuildApi } from '@entities/memo/app-build/app-build.api'
import { appBuildsQueryOptions } from '@entities/memo/app-build/app-build.query'
import { APP_PLATFORMS, type AppPlatform } from '@entities/memo/app-build/app-build.schema'
import { isApiError } from '@shared/api/api-error'
import { formatLocalDate } from '@shared/lib/date'
import { formatFileSize } from '@shared/lib/format-file-size'
import { isPhonePlatform } from '@shared/lib/is-phone-platform'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'

const NAME: Readonly<Record<AppPlatform, string>> = { ios: 'iPhone', macos: 'Mac' }
const ICON: Readonly<Record<AppPlatform, LucideIcon>> = { ios: Smartphone, macos: Laptop }

const subscribeToNothing = () => () => undefined

/** Installs the apps, which are in no store. An iPhone takes its app only from its own browser. */
export const AppSettings: FC = () => {
    const t = useTranslations('memo')
    const isPhone = useSyncExternalStore(subscribeToNothing, isPhonePlatform, () => false)
    const { data, error, refetch } = useQuery(appBuildsQueryOptions())
    const install = useMutation({
        mutationFn: appBuildApi.makeLink,
        onSuccess: ({ url }) => window.location.assign(url),
        onError: () => toast.error(t('appInstall.failed')),
    })

    const renderApp = (platform: AppPlatform) => {
        const Icon = ICON[platform]
        const build = data?.find((other) => other.platform === platform)
        const isElsewhere = platform === 'ios' && !isPhone
        const label = t(platform === 'ios' ? 'appInstall.install' : 'appInstall.download')

        return (
            <li key={platform} className='flex min-h-14 items-center gap-3 border-b border-border bg-card ps-3.5 pe-2.5'>
                <Icon aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                <span className='flex min-w-0 flex-1 flex-col gap-0.5 py-2'>
                    <span className='text-xs leading-normal font-medium'>{NAME[platform]}</span>
                    <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {build === undefined
                            ? t('appInstall.none')
                            : `${build.version} (${build.build}) · ${formatFileSize(build.size)} · ${formatLocalDate(build.createdAt)}`}
                    </span>
                    {build !== undefined && isElsewhere ? (
                        <span className='text-2xs leading-normal text-muted-foreground'>{t('appInstall.onPhone')}</span>
                    ) : null}
                </span>
                {build === undefined || isElsewhere ? null : (
                    <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={install.isPending}
                        aria-label={`${NAME[platform]}: ${label}`}
                        onClick={() => install.mutate(platform)}>
                        {label}
                    </Button>
                )}
            </li>
        )
    }

    const renderApps = () => {
        if (data === undefined && isApiError(error) && error.code === 'FORBIDDEN')
            return <p className='border-b border-border bg-card px-3.5 py-3 text-xs text-muted-foreground'>{t('appInstall.forbidden')}</p>
        if (data === undefined && error !== null)
            return (
                <LoadError
                    title={t('appInstall.loadFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (data === undefined) return <ListSkeleton label={t('settingsPage.name.app')} variant='double' count={APP_PLATFORMS.length} />
        return <ul aria-label={t('settingsPage.name.app')}>{APP_PLATFORMS.map(renderApp)}</ul>
    }

    return (
        <>
            <p className='border-b border-border px-3.5 py-3 text-xs leading-relaxed text-muted-foreground'>{t('appInstall.description')}</p>
            {renderApps()}
        </>
    )
}
