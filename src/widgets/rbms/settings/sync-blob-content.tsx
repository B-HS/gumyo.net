'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC, RefCallback } from 'react'
import { settingQueryOptions } from '@entities/rbms/setting/setting.query-options'
import { BarButton } from '@shared/ui/bar-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

type SyncBlobContentProps = { playerId: string; settingKey: string; closeButtonRef: RefCallback<HTMLElement>; onClose: () => void }

export const SyncBlobContent: FC<SyncBlobContentProps> = ({ playerId, settingKey, closeButtonRef, onClose }) => {
    const t = useTranslations('settings.syncBlobPanel')
    const tShared = useTranslations('pages.shared')
    const { data: blob, isError, isFetching, refetch } = useQuery(settingQueryOptions(playerId, settingKey))

    const renderContent = () => {
        if (blob)
            return (
                <pre tabIndex={0} className='overflow-x-auto bg-muted/40 p-3.5 font-mono text-2xs leading-4 whitespace-pre'>
                    {blob.content}
                </pre>
            )

        if (isError) return <SettingsLoadError title={t('contentLoadError')} isRetrying={isFetching} onRetry={refetch} />
        return <ListSkeleton label={tShared('loading')} hasClosingLine={false} />
    }

    return (
        <Section
            title={t('contentTitle', { key: settingKey })}
            end={
                <>
                    {blob && (
                        <BarButton
                            label={t('download')}
                            linkComponent='a'
                            download={`${settingKey}.${blob.format}`}
                            href={`data:text/plain;charset=utf-8,${encodeURIComponent(blob.content)}`}
                        />
                    )}
                    <BarButton ref={closeButtonRef} label={t('close')} onClick={onClose} />
                </>
            }>
            {renderContent()}
        </Section>
    )
}
