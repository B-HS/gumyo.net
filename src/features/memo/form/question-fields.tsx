'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import type { FormQuestion, MemoProperty } from '@entities/memo/database/database.schema'
import { SavedField } from '@features/memo/form/saved-field'
import { ChoiceChips } from '@features/memo/row-filter/choice-chips'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { SwitchField } from '@shared/ui/switch-field'

export type AskedQuestion = { question: FormQuestion; property: MemoProperty }

type QuestionFieldsProps = AskedQuestion & {
    /** The questions before this one, whose answers can decide whether it is there. */
    earlier: readonly AskedQuestion[]
    onChange: (changes: Partial<FormQuestion>) => void
    onRemove: () => void
}

const ALWAYS = ''
const TEXT_MAX_LENGTH = 300
const DESCRIPTION_MAX_LENGTH = 5000
const MOST_CHOICES = 100
const DECIDING_TYPES: readonly MemoProperty['type'][] = ['select', 'status', 'multi_select', 'checkbox']

/** What can be said about one question of a form. */
export const QuestionFields: FC<QuestionFieldsProps> = ({ question, property, earlier, onChange, onRemove }) => {
    const id = useId()
    const t = useTranslations('memo.form')

    const { shownIf } = question
    const deciding = earlier.filter((other) => DECIDING_TYPES.includes(other.property.type))
    const decider = deciding.find((other) => other.property.id === shownIf?.propertyId)?.property
    const answers =
        decider?.type === 'checkbox'
            ? [
                  { id: 'true', name: t('yes') },
                  { id: 'false', name: t('no') },
              ]
            : (decider?.options ?? [])

    const listFirstAnswer = (propertyId: string) => {
        const next = deciding.find((other) => other.property.id === propertyId)?.property
        return next?.type === 'checkbox' ? ['true'] : (next?.options ?? []).slice(0, 1).map((option) => option.id)
    }

    return (
        <div className='flex flex-col gap-4 border-b border-border bg-background p-3'>
            <SavedField
                id={`${id}-text`}
                label={t('questionText')}
                hint={t('questionHint', { name: property.name })}
                value={question.text ?? ''}
                placeholder={property.name}
                maxLength={TEXT_MAX_LENGTH}
                onSave={(text) => onChange({ text: text || undefined })}
            />
            <SavedField
                id={`${id}-description`}
                label={t('questionDescription')}
                value={question.description ?? ''}
                maxLength={DESCRIPTION_MAX_LENGTH}
                isLong
                onSave={(description) => onChange({ description: description || undefined })}
            />
            <SwitchField
                id={`${id}-required`}
                label={t('isRequired')}
                checked={question.isRequired}
                onCheckedChange={(isRequired) => onChange({ isRequired })}
            />
            {property.type === 'text' ? (
                <SwitchField id={`${id}-long`} label={t('isLong')} checked={question.isLong} onCheckedChange={(isLong) => onChange({ isLong })} />
            ) : null}
            {property.type === 'select' || property.type === 'status' ? (
                <SwitchField
                    id={`${id}-dropdown`}
                    label={t('isDropdown')}
                    checked={question.isDropdown}
                    onCheckedChange={(isDropdown) => onChange({ isDropdown })}
                />
            ) : null}
            {property.type === 'multi_select' ? (
                <FormField label={t('maxChoices')} htmlFor={`${id}-most`}>
                    <Input
                        key={question.maxChoices}
                        id={`${id}-most`}
                        type='number'
                        min={1}
                        max={MOST_CHOICES}
                        placeholder={t('maxChoicesNone')}
                        defaultValue={question.maxChoices ?? undefined}
                        onBlur={({ target: { valueAsNumber } }) =>
                            onChange({ maxChoices: valueAsNumber >= 1 ? Math.min(Math.floor(valueAsNumber), MOST_CHOICES) : undefined })
                        }
                        className='font-mono tabular-nums'
                    />
                </FormField>
            ) : null}
            {deciding.length === 0 ? null : (
                <FormField label={t('shownIf')} htmlFor={`${id}-when`}>
                    <OptionSelect
                        id={`${id}-when`}
                        options={[
                            { value: ALWAYS, label: t('shownAlways') },
                            ...deciding.map((other) => ({
                                value: other.property.id,
                                label: t('shownAfter', { name: other.question.text ?? other.property.name }),
                                isDisabled: listFirstAnswer(other.property.id).length === 0,
                            })),
                        ]}
                        value={decider?.id ?? ALWAYS}
                        onValueChange={(propertyId) =>
                            onChange({ shownIf: propertyId === ALWAYS ? undefined : { propertyId, anyOf: listFirstAnswer(propertyId) } })
                        }
                    />
                </FormField>
            )}
            {decider === undefined ? null : (
                <div className='flex flex-col gap-1.5'>
                    <p className='text-xs leading-4 font-medium'>{t('shownFor')}</p>
                    <ChoiceChips
                        label={t('shownFor')}
                        choices={answers}
                        chosen={shownIf?.anyOf ?? []}
                        onChange={(anyOf) => {
                            if (anyOf.length > 0) onChange({ shownIf: { propertyId: decider.id, anyOf } })
                        }}
                    />
                </div>
            )}
            <Button type='button' variant='outline' size='sm' onClick={onRemove} className='w-fit'>
                <Trash2 aria-hidden='true' />
                {t('questionRemove')}
            </Button>
        </div>
    )
}
