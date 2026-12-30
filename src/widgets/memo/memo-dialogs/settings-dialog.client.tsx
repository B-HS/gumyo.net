'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import {
    type FirstLine,
    MATH_RESULTS,
    MEMO_SORT_FIELDS,
    readMathResults,
    SHORTCUT_SETS,
    START_PAGES,
    WEEK_STARTS,
} from '@entities/memo/settings/settings.schema'
import { useCalendarUse } from '@features/memo/calendar/use-calendar-use'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { TEXT_SIZES } from '@features/memo/page-look/text-scale'
import { useTextSize } from '@features/memo/page-look/use-page-view'
import { AI_SETTINGS_PATH, WEBHOOKS_PATH } from '@shared/memo/constants/site'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

const FIRST_LINES = ['body', 'heading', 'subheading'] as const satisfies readonly FirstLine[]

type SettingsDialogProps = { onOpenChange: (isOpen: boolean) => void; onDialogOpen: (dialog: MemoDialog) => void }

/** What applies to all memos of the user. A change is there at once. */
export const SettingsDialog: FC<SettingsDialogProps> = ({ onOpenChange, onDialogOpen }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { isOn, choose } = useCalendarUse()
    const { textSize, changeTextSize } = useTextSize()

    const openScreen = (path: string) => {
        onOpenChange(false)
        openHref(path)
    }

    const renderScreenRow = (key: string, title: string, hint: string, onOpen: () => void) => (
        <div className='flex items-center justify-between gap-4'>
            <div className='flex min-w-0 flex-col gap-1'>
                <p className='text-xs leading-4 font-medium'>{title}</p>
                <p id={`${id}-${key}`} className='text-xs leading-relaxed text-muted-foreground'>
                    {hint}
                </p>
            </div>
            <Button
                type='button'
                variant='outline'
                size='sm'
                aria-label={`${title}: ${t('settingsWebhooksOpen')}`}
                aria-describedby={`${id}-${key}`}
                onClick={onOpen}
                className='shrink-0'>
                {t('settingsWebhooksOpen')}
            </Button>
        </div>
    )

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='memo-settings'>
                <DialogHeader>
                    <DialogTitle>{t('settings')}</DialogTitle>
                    <DialogDescription>{t('settingsDescription')}</DialogDescription>
                </DialogHeader>
                <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                    <FormField label={t('startPage.title')} htmlFor={`${id}-start`} hint={t('startPage.hint')}>
                        <OptionSelect
                            id={`${id}-start`}
                            options={START_PAGES.map((page) => ({ value: page, label: t(`startPage.${page}`) }))}
                            value={settings.client.startPage ?? 'all'}
                            onValueChange={(startPage) => changeSettings({ client: { startPage } })}
                        />
                    </FormField>
                    <FormField label={t('settingsSort')} htmlFor={`${id}-sort`} hint={t('settingsSortHint')}>
                        <SegmentedControl
                            aria-label={t('settingsSort')}
                            options={MEMO_SORT_FIELDS.map((field) => ({ value: field, label: t(`sortField.${field}`) }))}
                            value={settings.defaultSort}
                            onChange={(defaultSort) => changeSettings({ defaultSort })}
                            isFullWidth
                        />
                    </FormField>
                    <SwitchField
                        id={`${id}-groups`}
                        label={t('settingsGroups')}
                        checked={settings.client.groupsLists ?? true}
                        onCheckedChange={(groupsLists) => changeSettings({ client: { groupsLists } })}
                    />
                    <FormField label={t('look.textSize')} htmlFor={`${id}-text-size`} hint={t('look.textSizeHint')}>
                        <SegmentedControl
                            aria-label={t('look.textSize')}
                            options={TEXT_SIZES.map((size) => ({ value: size, label: t(`look.textSizeOf.${size}`) }))}
                            value={textSize}
                            onChange={changeTextSize}
                            isFullWidth
                        />
                    </FormField>
                    <FormField label={t('firstLine.title')} htmlFor={`${id}-first-line`} hint={t('firstLine.hint')}>
                        <SegmentedControl
                            aria-label={t('firstLine.title')}
                            options={FIRST_LINES.map((line) => ({ value: line, label: t(`firstLine.${line}`) }))}
                            value={settings.firstLine === 'title' ? 'body' : settings.firstLine}
                            onChange={(firstLine) => changeSettings({ firstLine })}
                            isFullWidth
                        />
                    </FormField>
                    <FormField label={t('settingsResults')} htmlFor={`${id}-results`} hint={t('settingsResultsHint')}>
                        <SegmentedControl
                            aria-label={t('settingsResults')}
                            options={MATH_RESULTS.map((choice) => ({ value: choice, label: t(`mathResults.${choice}`) }))}
                            value={readMathResults(settings)}
                            onChange={(mathResults) => changeSettings({ mathResults })}
                            isFullWidth
                        />
                    </FormField>
                    <SwitchField
                        id={`${id}-checked`}
                        label={t('settingsSortChecked')}
                        description={t('settingsSortCheckedHint')}
                        checked={settings.sortsCheckedItems}
                        onCheckedChange={(sortsCheckedItems) => changeSettings({ sortsCheckedItems })}
                    />
                    <SwitchField
                        id={`${id}-tags`}
                        label={t('settingsTags')}
                        description={t('settingsTagsHint')}
                        checked={settings.detectsTags}
                        onCheckedChange={(detectsTags) => changeSettings({ detectsTags })}
                    />
                    <SwitchField
                        id={`${id}-ids`}
                        label={t('pageId.setting')}
                        description={t('pageId.settingHint')}
                        checked={settings.client.copiesIds === true}
                        onCheckedChange={(copiesIds) => changeSettings({ client: { copiesIds } })}
                    />
                    <FormField label={t('settingsShortcuts')} htmlFor={`${id}-shortcuts`} hint={t('settingsShortcutsHint')}>
                        <SegmentedControl
                            aria-label={t('settingsShortcuts')}
                            options={SHORTCUT_SETS.map((set) => ({ value: set, label: t(`shortcutSet.${set}`) }))}
                            value={settings.client.shortcuts ?? 'notes'}
                            onChange={(shortcuts) => changeSettings({ client: { shortcuts } })}
                            isFullWidth
                        />
                    </FormField>
                    <SwitchField
                        id={`${id}-quick`}
                        label={t('settingsQuickNote')}
                        description={t('settingsQuickNoteHint')}
                        checked={settings.continuesQuickNote}
                        onCheckedChange={(continuesQuickNote) => changeSettings({ continuesQuickNote })}
                    />
                    <FormField label={t('settingsWeek')} htmlFor={`${id}-week`} hint={t('settingsWeekHint')}>
                        <SegmentedControl
                            aria-label={t('settingsWeek')}
                            options={WEEK_STARTS.map((day) => ({ value: day, label: t(`weekStart.${day}`) }))}
                            value={settings.weekStartsOn}
                            onChange={(weekStartsOn) => changeSettings({ weekStartsOn })}
                            isFullWidth
                        />
                    </FormField>
                    <SwitchField
                        id={`${id}-calendar`}
                        label={t('event.setting')}
                        description={t('event.settingHint')}
                        checked={settings.showsCalendar ?? isOn}
                        onCheckedChange={(showsCalendar) => void choose(showsCalendar)}
                    />
                    {renderScreenRow('notifications', t('notificationSettings'), t('settingsNotificationsHint'), () =>
                        onDialogOpen({ type: 'notifications' }),
                    )}
                    {renderScreenRow('lock', t('lock.settings'), t('lock.settingsHint'), () => onDialogOpen({ type: 'lock-settings' }))}
                    {renderScreenRow('kept', t('keep.title'), t('keep.settingsHint'), () => onDialogOpen({ type: 'kept-pages' }))}
                    {renderScreenRow('import', t('transfer.import'), t('transfer.settingsImport'), () => onDialogOpen({ type: 'import' }))}
                    {renderScreenRow('export', t('transfer.export'), t('transfer.settingsExport'), () =>
                        onDialogOpen({ type: 'export', root: null }),
                    )}
                    {renderScreenRow('ask', t('askSettings'), t('settingsAskHint'), () => openScreen(AI_SETTINGS_PATH))}
                    {renderScreenRow('webhooks', t('webhooks'), t('settingsWebhooksHint'), () => openScreen(WEBHOOKS_PATH))}
                </div>
            </DialogContent>
        </Dialog>
    )
}
