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
    Smartphone,
    Sparkles,
    Webhook,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { PaneBack } from '@features/memo/memo-pane/pane-back'
import { SETTINGS_SECTIONS, type SettingsSection } from '@shared/memo/constants/settings-section'
import { createSettingsHref } from '@shared/memo/lib/memo-route'
import { ListRow } from '@shared/ui/list-row'
import { ConnectionStatus } from '@features/memo/memo-pane/connection-status'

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
    app: Smartphone,
    developer: Code,
}

/** Everything that can be set for the whole app, in the place of the list. */
export const SettingsList: FC<SettingsListProps> = ({ section }) => {
    const t = useTranslations('memo')

    return (
        <MemoPane label={t('settings')} title={t('settings')} lead={<PaneBack />} status={<ConnectionStatus />}>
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
