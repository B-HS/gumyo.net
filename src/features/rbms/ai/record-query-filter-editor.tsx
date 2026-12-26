'use client'

import { useTranslations } from 'next-intl'
import { type FC, type FormEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import {
    AI_RECORD_QUERY_FIELD_OPS,
    AI_RECORD_QUERY_FIELDS,
    AI_RECORD_QUERY_FORM_LIMIT,
    AI_RECORD_QUERY_SORT_DIRS,
    AI_RECORD_QUERY_SORT_FIELDS,
    type AiRecordQueryField,
    type AiRecordQueryFilter,
    type AiRecordQueryIssue,
    type AiRecordQueryOp,
    type AiRecordQueryPlan,
} from '@entities/rbms/ai-record-query/ai-record-query.schema'
import { AI_PATTERN_TAGS } from '@shared/rbms/constants/ai-weakness'
import { BusyButton } from '@shared/ui/busy-button'
import { OptionSelect } from '@shared/ui/option-select'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type RecordQueryFilterEditorProps = {
    /** The conditions to start from. Give the editor a new `key` for the conditions of another question. */
    initialPlan: AiRecordQueryPlan
    issues: readonly AiRecordQueryIssue[]
    isRunning: boolean
    isDisabled: boolean
    onRun: (plan: AiRecordQueryPlan) => void
}

type DraftFilter = AiRecordQueryFilter & { id: string }

const { MAX_FILTERS, ROWS_MAX, ROWS_MIN } = AI_RECORD_QUERY_FORM_LIMIT
const DEFAULT_FIELD = 'lamp' satisfies AiRecordQueryField
const BOOLEAN_VALUES = ['true', 'false'] as const

const listOps = (field: AiRecordQueryField): readonly AiRecordQueryOp[] => AI_RECORD_QUERY_FIELD_OPS[field]

const createDraft = (filter: AiRecordQueryFilter): DraftFilter => ({ ...filter, id: crypto.randomUUID() })

const listIds = (filters: readonly DraftFilter[]) => filters.map(({ id }) => id)

/** Edits the conditions that a question became. An issue stays with its condition when others are added or removed. */
export const RecordQueryFilterEditor: FC<RecordQueryFilterEditorProps> = ({ initialPlan, issues, isRunning, isDisabled, onRun }) => {
    const [filters, setFilters] = useState(() => initialPlan.filters.map(createDraft))
    const [submittedIds, setSubmittedIds] = useState(() => listIds(filters))
    const [sortField, setSortField] = useState(initialPlan.sort_field)
    const [sortDir, setSortDir] = useState(initialPlan.sort_dir)
    const [limitText, setLimitText] = useState(String(initialPlan.limit))

    const t = useTranslations('ai.recordQueryEditor')
    const tAi = useTranslations('pages.ai')

    const updateFilter = (id: string, change: Partial<AiRecordQueryFilter>) =>
        setFilters((current) => current.map((filter) => (filter.id === id ? { ...filter, ...change } : filter)))

    const changeField = ({ id, op }: DraftFilter, field: AiRecordQueryField) => {
        const ops = listOps(field)
        updateFilter(id, { field, op: ops.includes(op) ? op : ops[0] })
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isRunning || isDisabled) return

        const limit = Number.parseInt(limitText, 10)
        setSubmittedIds(listIds(filters))
        onRun({
            filters: filters.map(({ field, op, value }) => ({ field, op, value })),
            sort_field: sortField,
            sort_dir: sortDir,
            limit: Number.isNaN(limit) ? ROWS_MAX : limit,
        })
    }

    const renderValue = ({ id, field, op, value }: DraftFilter, label: string, isInvalid: boolean) => {
        const isTag = field === 'tag' && op === 'eq'

        if (field === 'training' || isTag)
            return (
                <OptionSelect<string>
                    aria-label={label}
                    aria-invalid={isInvalid}
                    className='w-48 max-w-full'
                    placeholder={t('valuePick')}
                    options={
                        isTag
                            ? AI_PATTERN_TAGS.map((tag) => ({ value: tag, label: tAi(`patternTag.${tag}`) }))
                            : BOOLEAN_VALUES.map((choice) => ({ value: choice, label: t(`trainingValue.${choice}`) }))
                    }
                    value={value}
                    onValueChange={(nextValue) => updateFilter(id, { value: nextValue })}
                />
            )

        return (
            <Input
                aria-label={label}
                aria-invalid={isInvalid}
                autoComplete='off'
                className='w-48 max-w-full'
                placeholder={tAi(`queryValueHint.${field}`)}
                value={value}
                onKeyDown={preventComposingEnter}
                onChange={(event) => updateFilter(id, { value: event.target.value })}
            />
        )
    }

    return (
        <form aria-label={t('formLabel')} noValidate className='flex flex-col gap-3' onSubmit={handleSubmit}>
            {filters.length === 0 ? <p className='text-xs leading-5 break-keep text-muted-foreground'>{t('noFilters')}</p> : null}
            <ul aria-label={t('listLabel')} className='flex flex-col gap-2 empty:hidden'>
                {filters.map((filter, order) => {
                    const index = order + 1
                    const issue = issues.find((candidate) => submittedIds[candidate.index] === filter.id)

                    return (
                        <li
                            key={filter.id}
                            aria-label={t('conditionLabel', { index })}
                            className={cn('flex flex-wrap items-center gap-2 border border-border p-2', issue && 'border-destructive')}>
                            <OptionSelect
                                aria-label={t('fieldLabel', { index })}
                                className='w-36'
                                options={AI_RECORD_QUERY_FIELDS.map((value) => ({ value, label: tAi(`queryField.${value}`) }))}
                                value={filter.field}
                                onValueChange={(field) => changeField(filter, field)}
                            />
                            <OptionSelect
                                aria-label={t('opLabel', { index })}
                                className='w-28'
                                options={listOps(filter.field).map((value) => ({ value, label: tAi(`queryOp.${value}`) }))}
                                value={filter.op}
                                onValueChange={(op) => updateFilter(filter.id, { op })}
                            />
                            {renderValue(filter, t('valueLabel', { index }), issue !== undefined)}
                            <Button
                                type='button'
                                variant='ghost'
                                onClick={() => setFilters((current) => current.filter(({ id }) => id !== filter.id))}>
                                {t('removeLabel', { index })}
                            </Button>
                            {issue ? (
                                <p role='alert' className='w-full text-2xs leading-4 text-destructive'>
                                    {tAi(`queryIssue.${issue.reason}`)}
                                </p>
                            ) : null}
                        </li>
                    )
                })}
            </ul>
            <div className='flex flex-wrap items-center gap-2'>
                <Button
                    type='button'
                    variant='outline'
                    disabled={filters.length >= MAX_FILTERS}
                    onClick={() =>
                        setFilters((current) => [...current, createDraft({ field: DEFAULT_FIELD, op: listOps(DEFAULT_FIELD)[0], value: '' })])
                    }>
                    {t('add')}
                </Button>
                <OptionSelect
                    aria-label={t('sortFieldLabel')}
                    className='w-28'
                    options={AI_RECORD_QUERY_SORT_FIELDS.map((value) => ({ value, label: tAi(`querySort.${value}`) }))}
                    value={sortField}
                    onValueChange={setSortField}
                />
                <OptionSelect
                    aria-label={t('sortDirLabel')}
                    className='w-32'
                    options={AI_RECORD_QUERY_SORT_DIRS.toReversed().map((value) => ({ value, label: t(`sortDir.${value}`) }))}
                    value={sortDir}
                    onValueChange={setSortDir}
                />
                <Input
                    aria-label={t('limitLabel')}
                    inputMode='numeric'
                    className='w-20'
                    value={limitText}
                    onChange={(event) => setLimitText(event.target.value)}
                />
                <BusyButton type='submit' size='default' isBusy={isRunning} disabled={isDisabled}>
                    {t('run')}
                </BusyButton>
            </div>
            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('footnote', { min: ROWS_MIN, max: ROWS_MAX })}</p>
        </form>
    )
}
