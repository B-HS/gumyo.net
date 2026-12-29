'use client'

import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Label } from '@sharpening/core/components/label'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { Textarea } from '@sharpening/core/components/textarea'
import { cn } from '@sharpening/core/lib/cn'
import { createOptionValue, readOptionIds } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import type { AnswerProblem } from '@entities/memo/form/form'
import type { AskedType, OpenQuestion } from '@entities/memo/form/form.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { DateInput } from '@shared/ui/date-input'
import { joinIds } from '@shared/ui/join-ids'
import { OptionSelect } from '@shared/ui/option-select'

type FormQuestionProps = {
    question: OpenQuestion
    /** The answer to the question about the title, which is not a value. */
    title: string
    value: MemoValue | undefined
    problem: AnswerProblem | null
    onTitleChange: (title: string) => void
    onChange: (value: MemoValue | null) => void
}

type ControlProps = Omit<FormQuestionProps, 'problem'> & { id: string; labelId: string; describedBy: string | undefined; isWrong: boolean }

const NOTHING = ''
/** Few forms ask for a place, so the map only comes when it is wanted. */
const PlaceAnswer = dynamic(() => import('@features/memo/form/place-answer').then((module) => module.PlaceAnswer))
/** What an answer to the question about the title may have, which is less than a title can have. */
const FORM_TITLE_MAX_LENGTH = Math.min(TITLE_MAX_LENGTH, 300)
const LINES = 4

const INPUT_OF_TYPE = {
    url: { type: 'url', inputMode: 'url', autoComplete: 'url' },
    email: { type: 'email', inputMode: 'email', autoComplete: 'email' },
    phone: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
} as const

const readWritten = (value: MemoValue | undefined) => {
    if (value === undefined) return ''
    if ('text' in value) return value.text
    if ('url' in value) return value.url
    if ('email' in value) return value.email
    if ('phone' in value) return value.phone
    return 'number' in value ? String(value.number) : ''
}

const createWritten = (type: AskedType, text: string): MemoValue | null => {
    if (text.trim() === '') return null
    if (type === 'url') return { url: text.trim() }
    if (type === 'email') return { email: text.trim() }
    return type === 'phone' ? { phone: text } : { text }
}

const OptionName: FC<{ option: OpenQuestion['options'][number] }> = ({ option: { name, color } }) => (
    <>
        <ColorSwatch size={8} className={cn('shrink-0 border-0', OPTION_COLOR_CLASS[color ?? 'gray'])} />
        <span className='min-w-0 wrap-anywhere'>{name}</span>
    </>
)

const OneOption: FC<ControlProps> = ({ question, value, id, labelId, describedBy, isWrong, onChange }) => {
    const t = useTranslations('memo.form')
    const { type, options, isDropdown, isRequired } = question
    const [chosen = NOTHING] = value === undefined ? [] : readOptionIds(value)
    const choose = (optionId: string) => onChange(optionId === NOTHING ? null : createOptionValue(type, [optionId]))

    if (isDropdown)
        return (
            <OptionSelect
                id={id}
                aria-describedby={describedBy}
                aria-invalid={isWrong}
                options={[
                    { value: NOTHING, label: t(isRequired ? 'choose' : 'unchosen') },
                    ...options.map((option) => ({ value: option.id, label: option.name })),
                ]}
                value={chosen}
                defaultOption={NOTHING}
                onValueChange={choose}
            />
        )
    return (
        <div className='flex flex-col items-start gap-1'>
            <RadioGroup value={chosen} aria-labelledby={labelId} aria-describedby={describedBy} aria-invalid={isWrong} onValueChange={choose}>
                {options.map((option) => (
                    <Label key={option.id} htmlFor={`${id}-${option.id}`} className='min-h-5 w-fit cursor-pointer gap-2 leading-5 font-normal'>
                        <RadioGroupItem id={`${id}-${option.id}`} value={option.id} />
                        <OptionName option={option} />
                    </Label>
                ))}
            </RadioGroup>
            {chosen === NOTHING || isRequired ? null : (
                <Button type='button' variant='link' size='xs' onClick={() => onChange(null)} className='px-0 text-muted-foreground'>
                    {t('clear')}
                </Button>
            )}
        </div>
    )
}

const SeveralOptions: FC<ControlProps> = ({ question: { type, options, maxChoices }, value, id, labelId, describedBy, onChange }) => {
    const chosen = value === undefined ? [] : readOptionIds(value)
    const isFull = Boolean(maxChoices) && chosen.length >= (maxChoices ?? 0)

    return (
        <div role='group' aria-labelledby={labelId} aria-describedby={describedBy} className='flex flex-col gap-2'>
            {options.map((option) => {
                const isChosen = chosen.includes(option.id)
                return (
                    <div key={option.id} className='flex items-center gap-2'>
                        <Checkbox
                            id={`${id}-${option.id}`}
                            checked={isChosen}
                            disabled={isFull && !isChosen}
                            onCheckedChange={(isOn) =>
                                onChange(
                                    createOptionValue(type, isOn === true ? [...chosen, option.id] : chosen.filter((other) => other !== option.id)),
                                )
                            }
                        />
                        <Label
                            htmlFor={`${id}-${option.id}`}
                            className={cn('min-h-5 cursor-pointer gap-2 leading-5 font-normal', isFull && !isChosen && 'opacity-40')}>
                            <OptionName option={option} />
                        </Label>
                    </div>
                )
            })}
        </div>
    )
}

const YesControl: FC<ControlProps> = ({ value, id, describedBy, isWrong, onChange }) => {
    const t = useTranslations('memo.form')
    return (
        <div className='flex items-center gap-2'>
            <Checkbox
                id={id}
                checked={value !== undefined && 'checkbox' in value && value.checkbox}
                aria-describedby={describedBy}
                aria-invalid={isWrong}
                onCheckedChange={(isOn) => onChange(isOn === true ? { checkbox: true } : null)}
            />
            <span aria-hidden='true' className='text-xs leading-5'>
                {t('yes')}
            </span>
        </div>
    )
}

const Control: FC<ControlProps> = (props) => {
    const t = useTranslations('memo.form')
    const { question, title, value, id, describedBy, isWrong, onTitleChange, onChange } = props
    const { type, text, isLong } = question
    const shared = { id, 'aria-describedby': describedBy, 'aria-invalid': isWrong }

    switch (type) {
        case 'title':
            return <Input {...shared} value={title} maxLength={FORM_TITLE_MAX_LENGTH} onChange={({ target }) => onTitleChange(target.value)} />
        case 'select':
        case 'status':
            return <OneOption {...props} />
        case 'multi_select':
            return <SeveralOptions {...props} />
        case 'checkbox':
            return <YesControl {...props} />
        case 'date':
            return (
                <DateInput
                    ariaLabel={text}
                    aria-describedby={describedBy}
                    aria-invalid={isWrong}
                    id={id}
                    value={value !== undefined && 'date' in value ? value.date.from : null}
                    clearLabel={t('clearDate')}
                    onChange={(from) => onChange({ date: { from, to: null, timeZone: null } })}
                    onClear={() => onChange(null)}
                    className='max-w-60'
                />
            )
        case 'place':
            return <PlaceAnswer labelId={props.labelId} value={value} onChange={onChange} />
        case 'number':
            return (
                <Input
                    {...shared}
                    type='number'
                    step='any'
                    inputMode='decimal'
                    value={readWritten(value)}
                    onChange={({ target: { valueAsNumber } }) => onChange(Number.isNaN(valueAsNumber) ? null : { number: valueAsNumber })}
                    className='max-w-60 font-mono tabular-nums'
                />
            )
        case 'text':
            return isLong ? (
                <Textarea
                    {...shared}
                    rows={LINES}
                    value={readWritten(value)}
                    onChange={({ target }) => onChange(createWritten(type, target.value))}
                />
            ) : (
                <Input {...shared} value={readWritten(value)} onChange={({ target }) => onChange(createWritten(type, target.value))} />
            )
        default:
            return (
                <Input
                    {...shared}
                    {...INPUT_OF_TYPE[type]}
                    value={readWritten(value)}
                    onChange={({ target }) => onChange(createWritten(type, target.value))}
                />
            )
    }
}

const GROUP_TYPES: readonly AskedType[] = ['select', 'status', 'multi_select', 'place']

/** One question with the way to answer it. */
export const FormQuestion: FC<FormQuestionProps> = ({ problem, ...props }) => {
    const id = useId()
    const t = useTranslations('memo.form')
    const { propertyId, type, text, description, isRequired, isDropdown, maxChoices } = props.question

    const isGroup = GROUP_TYPES.includes(type) && !(isDropdown && type !== 'multi_select')
    const hint = maxChoices && type === 'multi_select' ? t('mostChoices', { count: maxChoices }) : ''
    const labelId = `${id}-label`

    return (
        <Field data-question={propertyId} className='gap-2 border-b border-border p-4 last:border-b-0'>
            <div className='flex flex-col gap-1'>
                <div className='flex items-start justify-between gap-3'>
                    <FieldLabel
                        {...(isGroup ? {} : { htmlFor: id })}
                        id={labelId}
                        data-invalid={problem !== null}
                        className='block min-w-0 leading-5 wrap-anywhere'>
                        {text}
                    </FieldLabel>
                    {isRequired ? <span className='shrink-0 text-2xs leading-5 text-muted-foreground'>{t('required')}</span> : null}
                </div>
                {description === '' && hint === '' ? null : (
                    <FieldDescription id={`${id}-hint`} className='whitespace-pre-line'>
                        {[description, hint].filter(Boolean).join('\n')}
                    </FieldDescription>
                )}
            </div>
            <Control
                {...props}
                id={id}
                labelId={labelId}
                isWrong={problem !== null}
                describedBy={joinIds(description !== '' || hint !== '' ? `${id}-hint` : false, problem !== null && `${id}-error`)}
            />
            <FieldError id={`${id}-error`} className='leading-4'>
                {problem === null ? null : t(`problem.${problem}`)}
            </FieldError>
        </Field>
    )
}
