'use client'

import {
    ArrowLeftRight,
    Bell,
    CalendarDays,
    Code,
    HardDriveDownload,
    Lock,
    type LucideIcon,
    PencilLine,
    Plug,
    Settings2,
    Sparkles,
    Webhook,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SETTINGS_SECTIONS, type SettingsSection } from '@shared/memo/constants/settings-section'
import { APP_PATH } from '@shared/memo/constants/site'
import { createSettingsHref } from '@shared/memo/lib/memo-route'
import { ListRow } from '@shared/ui/list-row'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'

type SettingsListProps = {
    /** `null` where the address names none. Beside the list the first one shows then. */
    section: SettingsSection | null
}

const ICON: Readonly<Record<SettingsSection, LucideIcon>> = {
    general: Settings2,
    writing: PencilLine,
    calendar: CalendarDays,
    notifications: Bell,
    lock: Lock,
    offline: HardDriveDownload,
    ai: Sparkles,
    connect: Plug,
    transfer: ArrowLeftRight,
    webhooks: Webhook,
    developer: Code,
}

/** Everything that can be set for the whole app, in the place of the list. */
export const SettingsList: FC<SettingsListProps> = ({ section }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()

    return (
        <MemoPane
            label={t('settings')}
            title={t('settings')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            status={connection === 'online' ? null : <ConnectionStatus />}>
            <ul aria-label={t('settings')}>
                {SETTINGS_SECTIONS.map((name) => {
                    const Icon = ICON[name]
                    return (
                        <ListRow
                            key={name}
                            title={t(`settingsPage.name.${name}`)}
                            description={t(`settingsPage.hint.${name}`)}
                            leading={<Icon aria-hidden='true' className='size-4 text-muted-foreground' />}
                            href={createSettingsHref(name)}
                            isCurrent={name === section}
                            linkComponent={MemoLink}
                            className={section === null && name === SETTINGS_SECTIONS[0] ? 'min-[53rem]:bg-muted/45' : undefined}
                        />
                    )
                })}
            </ul>
        </MemoPane>
    )
}
