'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { listSources } from '@entities/memo/database/database-parts'
import { type MemoView, SOURCE_VIEW_TYPES, type SourceViewType } from '@entities/memo/database/database.schema'
import { isDatabase, isListed } from '@entities/memo/page/page-tree'
import { useSourceName } from '@features/memo/database/use-source-name'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { ViewIcon } from '@features/memo/database-view/view-icon'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type AddWidgetDialogProps = { dashboard: MemoView; onOpenChange: (isOpen: boolean) => void }

type AddWidgetFormProps = {
    dashboard: MemoView
    firstRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}

const NAME_MAX_LENGTH = 100
/** A form asks somebody else, who does not see the dashboard. */
const WIDGET_TYPES = SOURCE_VIEW_TYPES.filter((type) => type !== 'form')

const AddWidgetForm: FC<AddWidgetFormProps> = ({ dashboard, firstRef, isPending, onSubmit }) => {
    const { pages, sources } = useMemoState()
    const own = listSources(sources, dashboard.pageId)
    const others = [...pages.values()]
        .filter((page) => isDatabase(page) && isListed(page) && page.id !== dashboard.pageId)
        .flatMap(({ id }) => listSources(sources, id))
    const choices = [...own, ...others]

    const [name, setName] = useState('')
    const [type, setType] = useState<SourceViewType>('chart')
    const [sourceId, setSourceId] = useState(choices[0]?.id ?? '')

    const id = useId()
    const t = useTranslations('memo')
    const getSourceName = useSourceName()
    const { addView } = useStructureCommands()

    const create = async () => (await addView({ pageId: dashboard.pageId, sourceId, blockId: dashboard.id, name: name.trim(), type })) !== null

    return (
        <DialogForm
            submitLabel={t('dashboard.addSubmit')}
            cancelLabel={t('cancel')}
            isPending={isPending}
            canSubmit={sourceId !== ''}
            onSubmit={() => onSubmit(create())}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label={t('dashboard.name')} htmlFor={`${id}-name`} hint={t('dashboard.nameHint')}>
                    <Input
                        ref={firstRef}
                        id={`${id}-name`}
                        aria-describedby={`${id}-name-hint`}
                        maxLength={NAME_MAX_LENGTH}
                        value={name}
                        onChange={({ target }) => setName(target.value)}
                    />
                </FormField>
                <SegmentedControl
                    aria-label={t('database.layout')}
                    columns={4}
                    options={WIDGET_TYPES.map((option) => ({
                        value: option,
                        ariaLabel: t(`database.viewType.${option}`),
                        label: (
                            <span className='flex flex-col items-center gap-1'>
                                <ViewIcon type={option} className='size-4' />
                                <span className='text-2xs leading-normal'>{t(`database.viewType.${option}`)}</span>
                            </span>
                        ),
                    }))}
                    value={type}
                    onChange={setType}
                    className='h-auto'
                    itemClassName='h-14'
                />
                <FormField label={t('dashboard.source')} htmlFor={`${id}-source`}>
                    <OptionSelect
                        id={`${id}-source`}
                        options={choices.map((source) => ({ value: source.id, label: getSourceName(source) }))}
                        value={sourceId}
                        onValueChange={setSourceId}
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}

/** Asks what a dashboard is to show next: which rows, and in what way. */
export const AddWidgetDialog: FC<AddWidgetDialogProps> = ({ dashboard, onOpenChange }) => {
    const firstRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('memo.dashboard')

    return (
        <SubmitDialog
            slot='add-widget-dialog'
            open
            title={t('add')}
            description={t('addDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => <AddWidgetForm dashboard={dashboard} firstRef={firstRef} isPending={isPending} onSubmit={submit} />}
        </SubmitDialog>
    )
}
