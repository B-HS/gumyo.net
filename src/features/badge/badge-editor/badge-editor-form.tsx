'use client'
'use no memo'

import { type FC, type PropsWithChildren, useId } from 'react'
import { FormProvider } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { BadgeAdvancedFields } from '@features/badge/badge-editor/badge-advanced-fields'
import { BadgeColorField } from '@features/badge/badge-editor/badge-color-field'
import { type BadgeChanges, useBadgeForm } from '@features/badge/badge-editor/use-badge-form'
import { fitBadgeWidth } from '@features/badge/fit-badge-width/fit-badge-width'
import { FONT_WEIGHTS, LOCAL_FONTS } from '@shared/badge/constants/font-options'
import { IMAGE_RULE } from '@shared/badge/constants/image-rule'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect, type OptionSelectOption } from '@shared/ui/option-select'

type BadgeEditorFormProps = PropsWithChildren<{
    badge: Badge
    onChange: (changes: BadgeChanges) => void
}>

const CORNER_OPTIONS: readonly OptionSelectOption<Badge['corner']>[] = [
    { value: 'square', label: 'Square' },
    { value: 'rounded', label: 'Rounded' },
    { value: 'pill', label: 'Pill' },
]

const SIDES = [
    { name: 'width', label: 'Width', select: ({ width }: Badge) => ({ width }) },
    { name: 'height', label: 'Height', select: ({ height }: Badge) => ({ height }) },
] as const

const GROUP_CLASS_NAME = 'grid grid-cols-2 gap-3.5 border-b border-border p-3.5'

const getFontWeights = ({ font, googleFont }: Badge) =>
    googleFont.trim() ? FONT_WEIGHTS : (LOCAL_FONTS.find(({ name }) => name === font)?.weights ?? FONT_WEIGHTS)

export const BadgeEditorForm: FC<BadgeEditorFormProps> = ({ badge, onChange, children }) => {
    const formId = useId()
    const { form, saveChanges, saveValidField } = useBadgeForm(badge, onChange)

    const { register, setValue, formState } = form
    const { errors } = formState
    const canFit = Boolean(badge.text.trim() || badge.icon || badge.iconUrl)
    const textId = `${formId}-text`
    const weightId = `${formId}-weight`
    const cornerId = `${formId}-corner`

    const handleColorChange = (name: 'color' | 'backgroundColor') => (color: string) => {
        setValue(name, color)
        saveChanges({ [name]: color })
    }

    const handleWeightChange = (value: string) => {
        const fontWeight = Number(value)
        setValue('fontWeight', fontWeight)
        saveChanges({ fontWeight })
    }

    const handleCornerChange = (corner: Badge['corner']) => {
        setValue('corner', corner)
        saveChanges({ corner })
    }

    const handleFit = () => {
        const width = fitBadgeWidth(badge)
        setValue('width', width, { shouldValidate: true })
        saveChanges({ width })
    }

    return (
        <FormProvider {...form}>
            <form noValidate aria-label='Badge settings' onSubmit={(event) => event.preventDefault()}>
                <div className={GROUP_CLASS_NAME}>
                    <FormField label='Text' htmlFor={textId} error={errors.text?.message} className='col-span-2'>
                        <Input
                            id={textId}
                            autoComplete='off'
                            spellCheck={false}
                            aria-invalid={Boolean(errors.text)}
                            aria-describedby={errors.text && `${textId}-error`}
                            {...register('text', { onChange: () => saveValidField('text', ({ text }) => ({ text })) })}
                        />
                    </FormField>
                    <div className='col-span-2'>
                        <BadgeColorField label='Background' value={badge.backgroundColor} onChange={handleColorChange('backgroundColor')} />
                    </div>
                    <div className='col-span-2'>
                        <BadgeColorField label='Text color' value={badge.color} onChange={handleColorChange('color')} />
                    </div>
                </div>
                <div className={GROUP_CLASS_NAME}>
                    {SIDES.map(({ name, label, select }) => {
                        const id = `${formId}-${name}`
                        const error = errors[name]?.message

                        return (
                            <FormField key={name} label={label} htmlFor={id} error={error}>
                                <Input
                                    id={id}
                                    type='number'
                                    inputMode='numeric'
                                    min={IMAGE_RULE.SIDE_MIN}
                                    max={IMAGE_RULE.SIDE_MAX}
                                    className='font-mono'
                                    aria-invalid={Boolean(error)}
                                    aria-describedby={error && `${id}-error`}
                                    {...register(name, { valueAsNumber: true, onChange: () => saveValidField(name, select) })}
                                />
                            </FormField>
                        )
                    })}
                    <FormField label='Weight' htmlFor={weightId}>
                        <OptionSelect
                            id={weightId}
                            options={getFontWeights(badge).map((weight) => ({ value: String(weight), label: String(weight) }))}
                            value={String(badge.fontWeight)}
                            onValueChange={handleWeightChange}
                        />
                    </FormField>
                    <FormField label='Corner' htmlFor={cornerId}>
                        <OptionSelect id={cornerId} options={CORNER_OPTIONS} value={badge.corner} onValueChange={handleCornerChange} />
                    </FormField>
                    <Button type='button' variant='outline' size='sm' disabled={!canFit} className='col-span-2' onClick={handleFit}>
                        Fit width to text
                    </Button>
                </div>
                {children}
                <BadgeAdvancedFields badge={badge} onChange={saveChanges} />
            </form>
        </FormProvider>
    )
}
