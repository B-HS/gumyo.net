'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { OPTION_COLORS, STATUS_GROUPS } from '@entities/memo/database/database.schema'
import { addOptionDraft, hasEarlierNamesake, moveOptionDraft, type OptionDraft } from '@entities/memo/database/option-draft'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { useDragLabels } from '@features/memo/database/use-drag-labels'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { OptionSelect } from '@shared/ui/option-select'
import { SwatchSelect } from '@shared/ui/swatch-select'

type OptionListFormProps = {
    drafts: readonly OptionDraft[]
    /** Whether the options say how far something has come. */
    hasGroups: boolean
    onChange: (drafts: readonly OptionDraft[]) => void
}

type OptionDraftRowProps = {
    draft: OptionDraft
    hasGroups: boolean
    hasNamesake: boolean
    shouldFocus: boolean
    onChange: (changes: Partial<OptionDraft>) => void
    onRemove: () => void
}

const OPTION_NAME_MAX_LENGTH = 100

const OptionDraftRow: FC<OptionDraftRowProps> = ({ draft, hasGroups, hasNamesake, shouldFocus, onChange, onRemove }) => {
    const t = useTranslations('memo')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: draft.id })

    const name = draft.name.trim() || t('database.optionNameless')
    const hint = t(draft.isNew ? 'database.optionTwice' : 'database.optionMerge')

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={cn('flex flex-col border-b border-border bg-popover last:border-b-0', isDragging && 'relative z-10 opacity-80')}>
            <div className='flex h-10 items-center gap-1 px-1'>
                <Button
                    ref={setActivatorNodeRef}
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label={t('database.drag', { name })}
                    className='cursor-grab touch-none text-muted-foreground'
                    {...attributes}
                    {...listeners}>
                    <GripVertical aria-hidden='true' />
                </Button>
                <SwatchSelect
                    aria-label={t('database.optionColor', { name })}
                    options={OPTION_COLORS.map((color) => ({
                        value: color,
                        label: t(`database.color.${color}`),
                        swatch: { className: cn('border-0', OPTION_COLOR_CLASS[color]) },
                    }))}
                    value={draft.color ?? 'gray'}
                    onValueChange={(value) => onChange({ color: OPTION_COLORS.find((color) => color === value) ?? null })}
                    className='h-8 w-24 shrink-0'
                />
                <Input
                    aria-label={t('database.optionName')}
                    autoComplete='off'
                    autoFocus={shouldFocus}
                    value={draft.name}
                    maxLength={OPTION_NAME_MAX_LENGTH}
                    onChange={(event) => onChange({ name: event.target.value })}
                    className='h-8 min-w-0 flex-1'
                />
                {hasGroups ? (
                    <OptionSelect
                        aria-label={t('database.optionGroup', { name })}
                        options={STATUS_GROUPS.map((group) => ({ value: group, label: t(`database.statusGroup.${group}`) }))}
                        value={draft.group ?? 'todo'}
                        onValueChange={(group) => onChange({ group })}
                        className='w-24 shrink-0 [&>select]:h-8'
                    />
                ) : null}
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('database.optionRemove', { name })}
                    onClick={onRemove}
                    className='text-muted-foreground'>
                    <X aria-hidden='true' />
                </Button>
            </div>
            {hasNamesake ? <p className='ps-9 pe-3 pb-2 text-2xs leading-4 text-muted-foreground'>{hint}</p> : null}
        </li>
    )
}

/** The options of a property as rows that can be named, colored, moved and removed. */
export const OptionListForm: FC<OptionListFormProps> = ({ drafts, hasGroups, onChange }) => {
    const [addedId, setAddedId] = useState<string | null>(null)
    const t = useTranslations('memo')
    const dragLabels = useDragLabels()

    const handleAdd = () => {
        const next = addOptionDraft(drafts, hasGroups ? 'todo' : null)
        setAddedId(next.at(-1)?.id ?? null)
        onChange(next)
    }

    return (
        <fieldset className='min-w-0'>
            <legend className='mb-2 text-xs leading-4 font-medium'>{t('database.options')}</legend>
            <div className='border border-border'>
                <SortableRows
                    ids={drafts.map(({ id }) => id)}
                    labels={dragLabels}
                    onReorder={(from, to) => onChange(moveOptionDraft(drafts, from, to))}>
                    <ul aria-label={t('database.options')}>
                        {drafts.map((draft, index) => (
                            <OptionDraftRow
                                key={draft.id}
                                draft={draft}
                                hasGroups={hasGroups}
                                hasNamesake={hasEarlierNamesake(drafts, index)}
                                shouldFocus={draft.id === addedId}
                                onChange={(changes) => onChange(drafts.map((other) => (other === draft ? { ...other, ...changes } : other)))}
                                onRemove={() => onChange(drafts.filter((other) => other !== draft))}
                            />
                        ))}
                    </ul>
                </SortableRows>
                <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={handleAdd}
                    className={cn('w-full justify-start', drafts.length > 0 && 'border-t border-t-border')}>
                    <Plus aria-hidden='true' />
                    {t('database.optionAdd')}
                </Button>
            </div>
        </fieldset>
    )
}
