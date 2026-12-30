'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { type MemoColorRule, type MemoProperty, type MemoView, OPTION_COLORS } from '@entities/memo/database/database.schema'
import { pickCompleteRules } from '@entities/memo/database/row-rule-fields'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { useMe } from '@features/memo/database/use-me'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { DialogForm } from '@shared/ui/dialog-form'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { SwatchSelect } from '@shared/ui/swatch-select'

type ViewColorsDialogProps = { view: MemoView; properties: readonly MemoProperty[]; onOpenChange: (isOpen: boolean) => void }

type DraftRule = { id: string; rule: MemoColorRule }

const MAX_RULES = 20
const WHOLE_ROW = ''

const createDraft = (rule: MemoColorRule): DraftRule => ({ id: crypto.randomUUID(), rule })

const ColorsForm: FC<ViewColorsDialogProps & { addRef: RefObject<HTMLButtonElement | null> }> = ({ view, properties, addRef, onOpenChange }) => {
    const [drafts, setDrafts] = useState<readonly DraftRule[]>(() => (view.config.colors ?? []).map(createDraft))
    const t = useTranslations('memo')
    const calendar = useMemoCalendar()
    const me = useMe()
    const { changeViewConfig } = useStructureCommands()

    const change = (id: string, changes: Partial<MemoColorRule>) =>
        setDrafts(drafts.map((draft) => (draft.id === id ? { id, rule: { ...draft.rule, ...changes } } : draft)))

    const handleAdd = () => {
        const color = OPTION_COLORS[(drafts.length + 1) % OPTION_COLORS.length] ?? 'gray'
        setDrafts([...drafts, createDraft({ filter: { match: 'all', conditions: [] }, color })])
    }

    /** A rule without a condition would color nothing, so it is left out. */
    const handleSubmit = () => {
        const colors = drafts
            .map(({ rule }) => ({ ...rule, filter: pickCompleteRules(rule.filter, { properties, calendar, me }) }))
            .filter(({ filter }) => filter.conditions.length > 0)
        changeViewConfig(view, { colors })
        onOpenChange(false)
    }

    return (
        <DialogForm submitLabel={t('smartFolderSubmit')} cancelLabel={t('cancel')} canSubmit onSubmit={handleSubmit}>
            <ScrollFrame>
                <ul aria-label={t('database.colors')}>
                    {drafts.map(({ id, rule }, index) => (
                        <li key={id} className='border-b border-border'>
                            <div className='flex items-center gap-1.5 bg-muted/30 py-2 ps-3 pe-2'>
                                <SwatchSelect
                                    aria-label={t('database.colorsName', { position: index + 1 })}
                                    options={OPTION_COLORS.map((color) => ({
                                        value: color,
                                        label: t(`database.color.${color}`),
                                        swatch: { className: OPTION_COLOR_CLASS[color] },
                                    }))}
                                    value={rule.color}
                                    onValueChange={(value) => change(id, { color: OPTION_COLORS.find((color) => color === value) ?? rule.color })}
                                    className='w-28 shrink-0'
                                />
                                <OptionSelect
                                    aria-label={t('database.colorTarget')}
                                    options={[
                                        { value: WHOLE_ROW, label: t('database.colorWholeRow') },
                                        ...properties.map((property) => ({ value: property.id, label: property.name })),
                                    ]}
                                    value={rule.propertyId ?? WHOLE_ROW}
                                    onValueChange={(propertyId) => change(id, { propertyId: propertyId === WHOLE_ROW ? null : propertyId })}
                                    className='min-w-0 flex-1'
                                />
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    aria-label={t('database.colorsRemove', { position: index + 1 })}
                                    onClick={() => setDrafts(drafts.filter((other) => other.id !== id))}>
                                    <Trash2 aria-hidden='true' />
                                </Button>
                            </div>
                            <FilterEditor
                                label={t('database.colorsName', { position: index + 1 })}
                                filter={rule.filter}
                                properties={properties}
                                onChange={(filter) => change(id, { filter })}
                            />
                        </li>
                    ))}
                </ul>
                {drafts.length < MAX_RULES ? (
                    <div className='flex h-10 items-center px-2'>
                        <Button ref={addRef} type='button' variant='ghost' size='sm' onClick={handleAdd}>
                            <Plus aria-hidden='true' />
                            {t('database.colorsAdd')}
                        </Button>
                    </div>
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Colors the rows that fit some conditions. */
export const ViewColorsDialog: FC<ViewColorsDialogProps> = (props) => {
    const addRef = useRef<HTMLButtonElement>(null)
    const t = useTranslations('memo')

    return (
        <SubmitDialog
            slot='view-colors-dialog'
            open
            title={t('database.colors')}
            description={t('database.colorsDescription')}
            initialFocusRef={addRef}
            onOpenChange={props.onOpenChange}>
            {() => <ColorsForm {...props} addRef={addRef} />}
        </SubmitDialog>
    )
}
