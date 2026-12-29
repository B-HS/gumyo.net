'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { MEMO_SORT_FIELDS, WEEK_STARTS } from '@entities/memo/settings/settings.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { WEBHOOKS_PATH } from '@shared/memo/constants/site'
import { FormField } from '@shared/ui/form-field'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'

/** What applies to all memos of the user. A change is there at once. */
export const SettingsDialog: FC<{ onOpenChange: (isOpen: boolean) => void }> = ({ onOpenChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()

    const handleWebhooksOpen = () => {
        onOpenChange(false)
        openHref(WEBHOOKS_PATH)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='memo-settings'>
                <DialogHeader>
                    <DialogTitle>{t('settings')}</DialogTitle>
                    <DialogDescription>{t('settingsDescription')}</DialogDescription>
                </DialogHeader>
                <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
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
                    <SwitchField
                        id={`${id}-results`}
                        label={t('settingsResults')}
                        description={t('settingsResultsHint')}
                        checked={settings.client.showsResults ?? true}
                        onCheckedChange={(showsResults) => changeSettings({ client: { showsResults } })}
                    />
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
                    <div className='flex items-center justify-between gap-4'>
                        <div className='flex min-w-0 flex-col gap-1'>
                            <p className='text-xs leading-4 font-medium'>{t('webhooks')}</p>
                            <p id={`${id}-webhooks`} className='text-xs leading-relaxed text-muted-foreground'>
                                {t('settingsWebhooksHint')}
                            </p>
                        </div>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            aria-describedby={`${id}-webhooks`}
                            onClick={handleWebhooksOpen}
                            className='shrink-0'>
                            {t('settingsWebhooksOpen')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
