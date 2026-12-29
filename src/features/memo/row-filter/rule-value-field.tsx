'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { type MemoOption, type MemoProperty, STATUS_GROUPS } from '@entities/memo/database/database.schema'
import type { RowRule } from '@entities/memo/database/row-filter'
import { getRuleValueKind, readSpan, SPAN_PRESETS } from '@entities/memo/database/row-rule-fields'
import { ME, readRelatedIds } from '@entities/memo/database/row-value'
import { toDay } from '@entities/memo/database/row-period'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { RelationPicker } from '@features/memo/database/relation-picker'
import { useMe } from '@features/memo/database/use-me'
import { usePeople } from '@features/memo/people/people-context'
import { usePersonName } from '@features/memo/people/use-person-name'
import { useRuleLabel } from '@features/memo/row-filter/use-rule-label'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { DateInput } from '@shared/ui/date-input'
import { OptionSelect } from '@shared/ui/option-select'

type RuleValueFieldProps = { rule: RowRule; property: MemoProperty; onChange: (value: unknown) => void }

type Choice = Pick<MemoOption, 'id' | 'name'> & { color?: MemoOption['color'] }

const readChosen = (value: unknown): readonly string[] => (Array.isArray(value) ? value.filter((part) => typeof part === 'string') : [])
const readDay = (value: unknown) => (typeof value === 'string' ? toDay(value) : null)

const ChoiceList: FC<{ label: string; choices: readonly Choice[]; chosen: readonly string[]; onChange: (ids: readonly string[]) => void }> = ({
    label,
    choices,
    chosen,
    onChange,
}) => {
    const t = useTranslations('memo')
    if (choices.length === 0) return <p className='text-2xs leading-4 text-muted-foreground'>{t('database.optionNone')}</p>

    return (
        <ul aria-label={label} className='flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pointer-coarse:gap-2.5'>
            {choices.map(({ id, name, color }) => {
                const isChosen = chosen.includes(id)
                return (
                    <li key={id} className='flex max-w-full min-w-0'>
                        <button
                            type='button'
                            aria-pressed={isChosen}
                            onClick={() => onChange(isChosen ? chosen.filter((other) => other !== id) : [...chosen, id])}
                            className={cn(
                                badgeVariants({ variant: isChosen ? 'default' : 'outline' }),
                                'relative min-w-0 gap-1.5 outline-none focus-visible:border-ring',
                                COARSE_POINTER_TOUCH_TARGET,
                            )}>
                            {color === undefined ? null : <ColorSwatch size={8} className={cn('border-0', OPTION_COLOR_CLASS[color ?? 'gray'])} />}
                            <span className='truncate leading-normal'>{name}</span>
                        </button>
                    </li>
                )
            })}
        </ul>
    )
}

/** What a property is compared with, in the way that goes with its type. Nothing for conditions that need no more. */
export const RuleValueField: FC<RuleValueFieldProps> = ({ rule: { operator, value }, property, onChange }) => {
    const t = useTranslations('memo')
    const { getSpanLabel } = useRuleLabel()
    const me = useMe()
    const people = usePeople()
    const namePerson = usePersonName()

    const label = t('database.ruleValue', { name: property.name })

    switch (getRuleValueKind(property, operator)) {
        case 'none':
            return null
        case 'people': {
            const others = people.filter(({ id }) => id !== me)
            const ids = [...new Set([ME, ...others.map(({ id }) => id), ...readChosen(value)])]
            return (
                <ChoiceList label={label} choices={ids.map((id) => ({ id, name: namePerson(id) }))} chosen={readChosen(value)} onChange={onChange} />
            )
        }
        case 'text':
            return (
                <Input
                    aria-label={label}
                    autoComplete='off'
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) => onChange(event.target.value)}
                />
            )
        case 'number':
            return (
                <Input
                    type='number'
                    step='any'
                    aria-label={label}
                    value={typeof value === 'number' ? value : ''}
                    onChange={({ target }) => onChange(Number.isNaN(target.valueAsNumber) ? undefined : target.valueAsNumber)}
                    className='font-mono tabular-nums'
                />
            )
        case 'flag':
            return (
                <OptionSelect
                    aria-label={label}
                    options={[
                        { value: 'true', label: t('database.checked') },
                        { value: 'false', label: t('database.unchecked') },
                    ]}
                    value={value === true ? 'true' : 'false'}
                    onValueChange={(next) => onChange(next === 'true')}
                />
            )
        case 'options':
            return <ChoiceList label={label} choices={property.options} chosen={readChosen(value)} onChange={onChange} />
        case 'rows':
            return (
                <div className='border border-border'>
                    <RelationPicker
                        property={{ ...property, config: { ...property.config, isSingle: undefined } }}
                        value={{ relation: readChosen(value) }}
                        initialQuery=''
                        onChange={(next) => onChange(readRelatedIds(next))}
                    />
                </div>
            )
        case 'groups':
            return (
                <ChoiceList
                    label={label}
                    choices={STATUS_GROUPS.map((group) => ({ id: group, name: t(`database.statusGroup.${group}`) }))}
                    chosen={readChosen(value)}
                    onChange={onChange}
                />
            )
        case 'day':
            return <DateInput ariaLabel={label} value={readDay(value)} onChange={onChange} />
        case 'days': {
            const [from, to] = readChosen(value)
            return (
                <div className='grid grid-cols-2 gap-2'>
                    <DateInput ariaLabel={t('database.dateStart')} value={readDay(from)} onChange={(day) => onChange([day, to ?? day])} />
                    <DateInput ariaLabel={t('database.dateEnd')} value={readDay(to)} onChange={(day) => onChange([from ?? day, day])} />
                </div>
            )
        }
        case 'span': {
            const chosen = JSON.stringify(value)
            const own = SPAN_PRESETS.some((preset) => JSON.stringify(preset) === chosen) ? null : readSpan(value)
            const presets = own === null ? SPAN_PRESETS : [own, ...SPAN_PRESETS]
            return (
                <OptionSelect
                    aria-label={label}
                    options={presets.map((preset) => ({ value: JSON.stringify(preset), label: getSpanLabel(preset) }))}
                    value={chosen}
                    onValueChange={(next) => onChange(presets.find((preset) => JSON.stringify(preset) === next))}
                />
            )
        }
    }
}
