'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { isGallery } from '@entities/memo/page/page-order'
import { MEMO_SORT_FIELDS, START_PAGES } from '@entities/memo/settings/settings.schema'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { TEXT_SIZES } from '@features/memo/page-look/text-scale'
import { useTextSize } from '@features/memo/page-look/use-page-view'
import { SettingChoice } from '@features/memo/settings/setting-choice'
import { SettingSwitch } from '@features/memo/settings/setting-switch'
import { createSettingId } from '@shared/memo/lib/memo-route'
import { OptionSelect } from '@shared/ui/option-select'
import { SectionBar } from '@shared/ui/section-bar'
import { SettingsRow } from '@shared/ui/settings-row'

/** What opens first, and how lists and memos look. */
export const GeneralSettings: FC = () => {
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { textSize, changeTextSize } = useTextSize()

    const startId = createSettingId('start')

    return (
        <>
            <SectionBar title={t('settingsPage.lists')} headingTag='h3' />
            <SettingsRow label={t('startPage.title')} htmlFor={startId} description={t('startPage.hint')} descriptionId={`${startId}-hint`}>
                <OptionSelect
                    id={startId}
                    aria-describedby={`${startId}-hint`}
                    options={START_PAGES.map((page) => ({ value: page, label: t(`startPage.${page}`) }))}
                    value={settings.client.startPage ?? 'all'}
                    onValueChange={(startPage) => changeSettings({ client: { startPage } })}
                />
            </SettingsRow>
            <SettingChoice
                name='sort'
                label={t('settingsSort')}
                description={t('settingsSortHint')}
                options={MEMO_SORT_FIELDS.map((field) => ({ value: field, label: t(`sortField.${field}`) }))}
                value={settings.defaultSort}
                onChange={(defaultSort) => changeSettings({ defaultSort })}
            />
            <SettingSwitch
                name='groups'
                label={t('settingsGroups')}
                description={t('settingsPage.groupsHint')}
                isOn={settings.client.groupsLists ?? true}
                onChange={(groupsLists) => changeSettings({ client: { groupsLists } })}
            />
            <SettingSwitch
                name='gallery'
                label={t('settingsPage.gallery')}
                description={t('settingsPage.galleryHint')}
                isOn={isGallery(null, settings)}
                onChange={(showsGallery) => changeSettings({ client: { showsGallery } })}
            />
            <SectionBar title={t('settingsPage.memos')} headingTag='h3' />
            <SettingChoice
                name='text-size'
                label={t('look.textSize')}
                description={t('look.textSizeHint')}
                options={TEXT_SIZES.map((size) => ({ value: size, label: t(`look.textSizeOf.${size}`) }))}
                value={textSize}
                onChange={changeTextSize}
            />
            <SettingSwitch
                name='contents'
                label={t('look.contents')}
                description={t('look.contentsHint')}
                isOn={settings.client.showsContents === true}
                onChange={(showsContents) => changeSettings({ client: { showsContents } })}
            />
        </>
    )
}
