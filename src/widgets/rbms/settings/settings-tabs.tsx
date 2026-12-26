'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import { BarStrip } from '@shared/ui/bar-strip'
import { AiCredentialPanel } from '@widgets/rbms/settings/ai-credential-panel'
import { AiUsagePanel } from '@widgets/rbms/settings/ai-usage-panel'
import { DanPanel } from '@widgets/rbms/settings/dan-panel'
import { GameAccountNotice } from '@widgets/rbms/settings/game-account-notice'
import { GameAccountPanel } from '@widgets/rbms/settings/game-account-panel'
import { ProfilePanel } from '@widgets/rbms/settings/profile-panel'
import { RivalPanel } from '@widgets/rbms/settings/rival-panel'
import { RivalSharingPanel } from '@widgets/rbms/settings/rival-sharing-panel'
import { DEFAULT_SETTINGS_TAB, type SettingsTab } from '@widgets/rbms/settings/settings-tab.constant'
import { SyncBlobPanel } from '@widgets/rbms/settings/sync-blob-panel'
import { TokenPanel } from '@widgets/rbms/settings/token-panel'

type SettingsTabsProps = { user: SessionUser; initialTab: SettingsTab }

const TABS = [
    { value: DEFAULT_SETTINGS_TAB, labelKey: 'profile', renderPanels: null },
    { value: 'tokens', labelKey: 'tokens', renderPanels: () => <TokenPanel /> },
    { value: 'sync', labelKey: 'sync', renderPanels: (playerId) => <SyncBlobPanel playerId={playerId} /> },
    {
        value: 'rivals',
        labelKey: 'rivals',
        renderPanels: (playerId) => (
            <>
                <RivalPanel playerId={playerId} />
                <RivalSharingPanel />
            </>
        ),
    },
    { value: 'dans', labelKey: 'dan', renderPanels: (playerId) => <DanPanel playerId={playerId} /> },
    {
        value: 'ai',
        labelKey: 'ai',
        renderPanels: () => (
            <>
                <AiCredentialPanel />
                <AiUsagePanel />
            </>
        ),
    },
] as const satisfies readonly { value: SettingsTab; labelKey: string; renderPanels: ((playerId: string) => ReactNode) | null }[]

/** Every tab but the first belongs to the game account, so somebody without one is asked to link it there. */
export const SettingsTabs: FC<SettingsTabsProps> = ({ user, initialTab }) => {
    const t = useTranslations('settings.settingsTabs')
    const tRoute = useTranslations('pages.route.settings')

    const { loginId } = user

    return (
        <Tabs defaultValue={initialTab} className='min-w-0 flex-1'>
            <TabsList asChild aria-label={tRoute('title')} className='shrink-0'>
                <BarStrip>
                    {TABS.map(({ value, labelKey }) => (
                        <TabsTrigger key={value} value={value}>
                            {t(labelKey)}
                        </TabsTrigger>
                    ))}
                </BarStrip>
            </TabsList>
            {TABS.map(({ value, renderPanels }) => (
                <TabsContent key={value} value={value} className='min-w-0 flex-col data-[state=active]:flex'>
                    {renderPanels === null && (
                        <>
                            <ProfilePanel user={user} />
                            <GameAccountPanel userId={user.id} />
                        </>
                    )}
                    {renderPanels !== null && (loginId === null ? <GameAccountNotice /> : renderPanels(loginId))}
                </TabsContent>
            ))}
        </Tabs>
    )
}
