'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { CONDITION_FIELDS, createCondition, listPresets, TAG_OPERATORS } from '@entities/memo/filter/condition-fields'
import type { MemoCondition } from '@entities/memo/filter/filter.schema'
import type { MemoTag } from '@entities/memo/tag/tag-list'
import { hasTag, isSameTag } from '@entities/memo/tag/tag-name'
import { useConditionLabel } from '@features/memo/memo-condition/use-condition-label'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type ConditionRowProps = {
    /** `null` is a condition that the app does not know. It can only be taken away. */
    condition: MemoCondition | null
    tags: readonly MemoTag[]
    onChange: (condition: MemoCondition) => void
    onRemove: () => void
}

type TagCondition = Extract<MemoCondition, { field: 'tag' }>

const TagChoice: FC<{ condition: TagCondition; tags: readonly MemoTag[]; onChange: (condition: TagCondition) => void }> = ({
    condition,
    tags,
    onChange,
}) => {
    const t = useTranslations('memo')
    const missing = condition.value.filter((name) => !tags.some((tag) => isSameTag(tag.name, name)))
    const names = [...missing, ...tags.map(({ name }) => name)]

    const toggle = (name: string) =>
        onChange({
            ...condition,
            value: hasTag(condition.value, name) ? condition.value.filter((other) => !isSameTag(other, name)) : [...condition.value, name],
        })

    if (names.length === 0) return <p className='text-2xs leading-4 text-muted-foreground'>{t('conditionNoTags')}</p>

    return (
        <ScrollFrame className='max-h-20'>
            <ul aria-label={t('tags')} className='flex flex-wrap gap-1.5 pointer-coarse:gap-2.5'>
                {names.map((name) => {
                    const isChosen = hasTag(condition.value, name)
                    return (
                        <li key={name} className='flex max-w-full min-w-0'>
                            <button
                                type='button'
                                aria-pressed={isChosen}
                                onClick={() => toggle(name)}
                                className={cn(
                                    badgeVariants({ variant: isChosen ? 'default' : 'outline' }),
                                    'relative min-w-0 outline-none focus-visible:border-ring',
                                    COARSE_POINTER_TOUCH_TARGET,
                                )}>
                                <span className='truncate leading-normal'>#{name}</span>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </ScrollFrame>
    )
}

/** One condition of a smart folder: what it is about, and what must be true of that. */
export const ConditionRow: FC<ConditionRowProps> = ({ condition, tags, onChange, onRemove }) => {
    const t = useTranslations('memo')
    const getLabel = useConditionLabel()

    const presets = condition === null ? [] : listPresets(condition)

    const renderValue = () => {
        if (condition === null) return <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{t('conditionUnknown')}</span>
        if (condition.field === 'tag')
            return (
                <OptionSelect
                    aria-label={t('conditionTagOperator')}
                    options={TAG_OPERATORS.map((operator) => ({ value: operator, label: t(`condition.tagOperator.${operator}`) }))}
                    value={condition.operator}
                    onValueChange={(operator) => onChange({ ...condition, operator })}
                    className='min-w-0 flex-1'
                />
            )
        if (condition.field === 'text')
            return (
                <Input
                    aria-label={t('conditionText')}
                    autoComplete='off'
                    value={condition.value}
                    onChange={(event) => onChange({ ...condition, value: event.target.value })}
                    className='min-w-0 flex-1'
                />
            )
        return (
            <OptionSelect
                aria-label={t('conditionValue')}
                options={presets.map((preset) => ({ value: JSON.stringify(preset), label: getLabel(preset) }))}
                value={JSON.stringify(condition)}
                onValueChange={(value) => {
                    const preset = presets.find((other) => JSON.stringify(other) === value)
                    if (preset) onChange(preset)
                }}
                className='min-w-0 flex-1'
            />
        )
    }

    return (
        <li data-slot='condition-row' className='flex flex-col gap-2 border-b border-border px-4 py-2.5'>
            <div className='flex items-center gap-2'>
                {condition === null ? null : (
                    <OptionSelect
                        aria-label={t('conditionField')}
                        options={CONDITION_FIELDS.map((field) => ({ value: field, label: t(`condition.field.${field}`) }))}
                        value={condition.field}
                        onValueChange={(field) => onChange(createCondition(field))}
                        className='w-32 shrink-0'
                    />
                )}
                {renderValue()}
                <Button type='button' variant='ghost' size='icon-sm' aria-label={t('conditionRemove')} onClick={onRemove}>
                    <X aria-hidden='true' />
                </Button>
            </div>
            {condition?.field === 'tag' ? <TagChoice condition={condition} tags={tags} onChange={onChange} /> : null}
        </li>
    )
}
