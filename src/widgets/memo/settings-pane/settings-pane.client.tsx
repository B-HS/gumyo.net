'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { ConnectGuide } from '@features/memo/connect-guide/connect-guide'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import type { SettingsSection } from '@shared/memo/constants/settings-section'
import { SETTINGS_PATH } from '@shared/memo/constants/site'
import { PageBarBack } from '@shared/ui/page-bar-back'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { AiSettings } from '@widgets/memo/settings-pane/ai-settings.client'
import { CalendarSettings } from '@widgets/memo/settings-pane/calendar-settings.client'
import { DeveloperSettings } from '@widgets/memo/settings-pane/developer-settings.client'
import { GeneralSettings } from '@widgets/memo/settings-pane/general-settings.client'
import { LockSettings } from '@widgets/memo/settings-pane/lock-settings.client'
import { NotificationSettings } from '@widgets/memo/settings-pane/notification-settings.client'
import { OfflineSettings } from '@widgets/memo/settings-pane/offline-settings.client'
import { TransferSettings } from '@widgets/memo/settings-pane/transfer-settings.client'
import { WritingSettings } from '@widgets/memo/settings-pane/writing-settings.client'

type SettingsPaneProps = {
    /** The webhooks have a pane of their own. */
    section: Exclude<SettingsSection, 'webhooks'>
    onDialogOpen: (dialog: MemoDialog) => void
}

/** One part of the settings. A change is there at once. Give it the part as `key`. */
export const SettingsPane: FC<SettingsPaneProps> = ({ section, onDialogOpen }) => {
    const t = useTranslations('memo')

    /** A link from elsewhere names the one setting that it means. */
    useEffect(() => {
        const { hash } = window.location
        if (hash !== '') document.getElementById(hash.slice(1))?.focus()
    }, [])

    const renderContent = () => {
        switch (section) {
            case 'general':
                return <GeneralSettings />
            case 'writing':
                return <WritingSettings />
            case 'calendar':
                return <CalendarSettings />
            case 'notifications':
                return <NotificationSettings />
            case 'lock':
                return <LockSettings onDialogOpen={onDialogOpen} />
            case 'offline':
                return <OfflineSettings />
            case 'ai':
                return <AiSettings onDialogOpen={onDialogOpen} />
            case 'connect':
                return (
                    <div className='max-w-2xl p-3.5'>
                        <ConnectGuide />
                    </div>
                )
            case 'transfer':
                return <TransferSettings onDialogOpen={onDialogOpen} />
            case 'developer':
                return <DeveloperSettings />
        }
    }

    return (
        <MemoPane
            label={t(`settingsPage.name.${section}`)}
            title={t(`settingsPage.name.${section}`)}
            lead={
                <div className='flex shrink-0 items-stretch min-[53rem]:hidden'>
                    <PageBarBack variant='icon' href={SETTINGS_PATH} label={t('settingsPage.back')} linkComponent={MemoLink} />
                </div>
            }>
            <div className='@container/settings flex min-w-0 flex-col'>{renderContent()}</div>
        </MemoPane>
    )
}
