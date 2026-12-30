'use client'

import { useQuery } from '@tanstack/react-query'
import { BellRing, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { devicesQueryOptions } from '@entities/memo/device/device.query'
import type { MemoDevice } from '@entities/memo/device/device.schema'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { getDeviceId } from '@features/memo/push/push-subscription'
import { useDeviceCommands } from '@features/memo/push/use-device-commands'
import { usePush } from '@features/memo/push/use-push'
import { formatLocalDateTime } from '@shared/lib/date'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SwitchField } from '@shared/ui/switch-field'

const SKELETON_COUNT = 2

/** Where the user is told of something while the app is closed, and what such a notification shows. */
export const NotificationsDialog: FC<{ onOpenChange: (isOpen: boolean) => void }> = ({ onOpenChange }) => {
    const id = useId()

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
            <li key={deviceId} className='flex min-h-12 items-center gap-1 border-t border-border py-2 ps-4 pe-2'>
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
        if (data.items.length === 0) return <p className='border-t border-border px-4 py-3 text-xs text-muted-foreground'>{t('devicesEmpty')}</p>
        return <ul aria-label={t('devices')}>{data.items.map(renderDevice)}</ul>
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='notifications-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('notificationSettings')}</DialogTitle>
                    <DialogDescription>{t('notificationSettingsDescription')}</DialogDescription>
                </DialogHeader>
                <div className='flex min-h-0 flex-col overflow-y-auto'>
                    <div className='flex flex-col gap-5 p-4'>
                        <SwitchField
                            id={`${id}-push`}
                            label={t('pushHere')}
                            description={t(`pushStatus.${status ?? 'off'}`)}
                            checked={status === 'on'}
                            disabled={isBlocked || isPending}
                            onCheckedChange={(isOn) => void (isOn ? start() : stop())}
                        />
                        <SwitchField
                            id={`${id}-titles`}
                            label={t('pushHidesTitles')}
                            description={t('pushHidesTitlesHint')}
                            checked={settings.hidesTitles}
                            onCheckedChange={(hidesTitles) => changeSettings({ hidesTitles })}
                        />
                        <SwitchField
                            id={`${id}-mentions`}
                            label={t('mutesMentions')}
                            description={t('mutesMentionsHint')}
                            checked={settings.mutesMentions}
                            onCheckedChange={(mutesMentions) => changeSettings({ mutesMentions })}
                        />
                    </div>
                    <h3 className='border-t border-border bg-muted/30 px-4 py-2 text-2xs leading-none font-medium text-muted-foreground'>
                        {t('devices')}
                    </h3>
                    {renderDevices()}
                </div>
            </DialogContent>
        </Dialog>
    )
}
