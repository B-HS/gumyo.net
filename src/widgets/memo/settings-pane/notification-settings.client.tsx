'use client'

import { useQuery } from '@tanstack/react-query'
import { BellRing, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { devicesQueryOptions } from '@entities/memo/device/device.query'
import type { MemoDevice } from '@entities/memo/device/device.schema'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { getDeviceId } from '@features/memo/push/push-subscription'
import { useDeviceCommands } from '@features/memo/push/use-device-commands'
import { usePush } from '@features/memo/push/use-push'
import { SettingSwitch } from '@features/memo/settings/setting-switch'
import { formatLocalDateTime } from '@shared/lib/date'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SectionBar } from '@shared/ui/section-bar'

const SKELETON_COUNT = 2

/** Where the user is told of something while the app is closed, and what such a notification shows. */
export const NotificationSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { status, isPending, start, stop } = usePush()
    const { remove, test } = useDeviceCommands()
    const { data, isError, refetch } = useQuery({ ...devicesQueryOptions(), staleTime: 0 })

    const isBlocked = status === undefined || status === 'unsupported' || status === 'denied'
    const ownId = getDeviceId()

    const renderDevice = ({ id: deviceId, name, isReachable, lastUsedAt }: MemoDevice) => {
        const isOwn = deviceId === ownId
        const shownName = name === '' ? t('nameless') : name
        const notes = [
            isOwn ? t('deviceIsThis') : t('deviceUsedAt', { time: formatLocalDateTime(lastUsedAt) }),
            isReachable ? null : t('deviceIsOff'),
        ]
        return (
            <li key={deviceId} className='flex min-h-12 items-center gap-1 border-b border-border bg-card py-2 ps-3.5 pe-2'>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='truncate text-xs leading-normal'>{shownName}</span>
                    <span className='truncate text-2xs leading-normal text-muted-foreground'>{notes.filter((note) => note !== null).join(', ')}</span>
                </span>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    disabled={!isReachable}
                    aria-label={t('deviceTest', { name: shownName })}
                    onClick={() => void test(deviceId)}>
                    <BellRing aria-hidden='true' />
                </Button>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    disabled={isOwn && isPending}
                    aria-label={t('deviceRemove', { name: shownName })}
                    onClick={() => void (isOwn ? stop() : remove(deviceId))}>
                    <Trash2 aria-hidden='true' />
                </Button>
            </li>
        )
    }

    const renderDevices = () => {
        if (data === undefined && isError)
            return (
                <LoadError
                    title={t('devicesFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (data === undefined) return <ListSkeleton label={t('devices')} variant='double' count={SKELETON_COUNT} />
        if (data.items.length === 0)
            return <p className='border-b border-border bg-card px-3.5 py-3 text-xs text-muted-foreground'>{t('devicesEmpty')}</p>
        return <ul aria-label={t('devices')}>{data.items.map(renderDevice)}</ul>
    }

    return (
        <>
            <p className='border-b border-border px-3.5 py-3 text-xs leading-relaxed text-muted-foreground'>{t('notificationSettingsDescription')}</p>
            <SettingSwitch
                name='push'
                label={t('pushHere')}
                description={t(`pushStatus.${status ?? 'off'}`)}
                isOn={status === 'on'}
                isDisabled={isBlocked || isPending}
                onChange={(isOn) => void (isOn ? start() : stop())}
            />
            <SettingSwitch
                name='push-titles'
                label={t('pushHidesTitles')}
                description={t('pushHidesTitlesHint')}
                isOn={settings.hidesTitles}
                onChange={(hidesTitles) => changeSettings({ hidesTitles })}
            />
            <SettingSwitch
                name='mentions'
                label={t('mutesMentions')}
                description={t('mutesMentionsHint')}
                isOn={settings.mutesMentions}
                onChange={(mutesMentions) => changeSettings({ mutesMentions })}
            />
            <SectionBar title={t('devices')} headingTag='h3' />
            {renderDevices()}
        </>
    )
}
