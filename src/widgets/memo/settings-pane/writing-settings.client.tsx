'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { type FirstLine, MATH_RESULTS, readMathResults, SHORTCUT_SETS } from '@entities/memo/settings/settings.schema'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { SettingChoice } from '@features/memo/settings/setting-choice'
import { SettingSwitch } from '@features/memo/settings/setting-switch'

const FIRST_LINES = ['body', 'heading', 'subheading'] as const satisfies readonly FirstLine[]

/** What the editor does by itself. */
export const WritingSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    return (
        <>
            <SettingChoice
                name='first-line'
                label={t('firstLine.title')}
                description={t('firstLine.hint')}
                options={FIRST_LINES.map((line) => ({ value: line, label: t(`firstLine.${line}`) }))}
                value={settings.firstLine === 'title' ? 'body' : settings.firstLine}
                onChange={(firstLine) => changeSettings({ firstLine })}
            />
            <SettingChoice
                name='results'
                label={t('settingsResults')}
                description={t('settingsResultsHint')}
                options={MATH_RESULTS.map((choice) => ({ value: choice, label: t(`mathResults.${choice}`) }))}
                value={readMathResults(settings)}
                onChange={(mathResults) => changeSettings({ mathResults })}
            />
            <SettingChoice
                name='shortcuts'
                label={t('settingsShortcuts')}
                description={t('settingsShortcutsHint')}
                options={SHORTCUT_SETS.map((set) => ({ value: set, label: t(`shortcutSet.${set}`) }))}
                value={settings.client.shortcuts ?? 'notes'}
                onChange={(shortcuts) => changeSettings({ client: { shortcuts } })}
            />
            <SettingSwitch
                name='checked'
                label={t('settingsSortChecked')}
                description={t('settingsSortCheckedHint')}
                isOn={settings.sortsCheckedItems}
                onChange={(sortsCheckedItems) => changeSettings({ sortsCheckedItems })}
            />
            <SettingSwitch
                name='tags'
                label={t('settingsTags')}
                description={t('settingsTagsHint')}
                isOn={settings.detectsTags}
                onChange={(detectsTags) => changeSettings({ detectsTags })}
            />
            <SettingSwitch
                name='quick-note'
                label={t('settingsQuickNote')}
                description={t('settingsQuickNoteHint')}
                isOn={settings.continuesQuickNote}
                onChange={(continuesQuickNote) => changeSettings({ continuesQuickNote })}
            />
        </>
    )
}
