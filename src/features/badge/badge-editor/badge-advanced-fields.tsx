'use client'
'use no memo'

import { ChevronDown } from 'lucide-react'
import { type FC, useId, useState } from 'react'
import { type FieldPath, useFormContext } from 'react-hook-form'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { ScreenColorButton } from '@features/badge/badge-editor/screen-color-button'
import type { BadgeChanges } from '@features/badge/badge-editor/use-badge-form'
import { FONT_WEIGHTS, LOCAL_FONTS } from '@shared/badge/constants/font-options'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'
import { IMAGE_RULE } from '@shared/badge/constants/image-rule'
import { FormField } from '@shared/ui/form-field'
import { HexColorInput } from '@shared/ui/hex-color-input'
import { joinIds } from '@shared/ui/join-ids'
import { OptionSelect } from '@shared/ui/option-select'

type BadgeAdvancedFieldsProps = {
    badge: Badge
    onChange: (changes: BadgeChanges) => void
}

const CHECKED_FIELDS = ['googleFont', 'fontSize', 'iconSize', 'iconUrl', 'tailwind', 'css'] as const

const FONT_SELECT_OPTIONS = LOCAL_FONTS.map(({ name }) => ({ value: name, label: name }))
const ICON_SELECT_OPTIONS = [{ value: '', label: 'None' }, ...ICON_OPTIONS]

const COLOR_FIELDS = [
    {
        name: 'backgroundColor',
        label: 'Background hex',
        pickerLabel: 'Choose the background color',
        screenLabel: 'Pick the background from the screen',
    },
    { name: 'color', label: 'Text hex', pickerLabel: 'Choose the text color', screenLabel: 'Pick the text color from the screen' },
] as const

const getNearestWeight = (font: string, weight: number) => {
    const weights = LOCAL_FONTS.find(({ name }) => name === font)?.weights ?? FONT_WEIGHTS

    return weights.reduce((nearest, candidate) => (Math.abs(candidate - weight) < Math.abs(nearest - weight) ? candidate : nearest))
}

const readOptionalNumber = (value: string | number | null) => (value === '' || value === null ? null : Number(value))

export const BadgeAdvancedFields: FC<BadgeAdvancedFieldsProps> = ({ badge, onChange }) => {
    const fieldsId = useId()
    const [isOpen, setIsOpen] = useState(false)

    const { register, setValue, getValues, trigger, formState } = useFormContext<Badge>()
    const { errors } = formState
    const problemCount = CHECKED_FIELDS.filter((name) => errors[name]).length
    const getId = (name: FieldPath<Badge>) => `${fieldsId}-${name}`

    const getFieldProps = (name: (typeof CHECKED_FIELDS)[number], hint?: string) => ({
        htmlFor: getId(name),
        hint,
        error: errors[name]?.message,
    })

    const getInputProps = (name: (typeof CHECKED_FIELDS)[number], hasHint = false) => ({
        'id': getId(name),
        'autoComplete': 'off',
        'spellCheck': false,
        'aria-invalid': Boolean(errors[name]),
        'aria-describedby': joinIds(hasHint && `${getId(name)}-hint`, errors[name] && `${getId(name)}-error`),
    })

    const saveValidField = async (name: FieldPath<Badge>, select: (values: Badge) => BadgeChanges) => {
        if (await trigger(name)) onChange(select(getValues()))
    }

    const handleFontChange = (font: string) => {
        const fontWeight = getNearestWeight(font, badge.fontWeight)
        setValue('font', font)
        setValue('googleFont', '', { shouldValidate: true })
        setValue('fontWeight', fontWeight)
        onChange({ font, googleFont: '', fontWeight })
    }

    const handleGoogleFontChange = async () => {
        if (!(await trigger('googleFont'))) return

        const { font, googleFont, fontWeight: currentWeight } = getValues()
        const fontWeight = googleFont.trim() ? currentWeight : getNearestWeight(font, currentWeight)
        setValue('fontWeight', fontWeight)
        onChange({ googleFont, fontWeight })
    }

    const handleIconChange = (icon: string) => {
        setValue('icon', icon)
        onChange({ icon })
    }

    const handleColorChange = (name: 'color' | 'backgroundColor') => (color: string) => {
        setValue(name, color)
        onChange({ [name]: color })
    }

    return (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <h3>
                <CollapsibleTrigger className='flex h-9 w-full items-center gap-2.5 px-3.5 text-start text-xs font-semibold outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    Advanced
                    {!isOpen && problemCount > 0 ? (
                        <span className='text-2xs font-normal text-destructive'>
                            {problemCount === 1 ? '1 field needs fixing' : `${problemCount} fields need fixing`}
                        </span>
                    ) : null}
                    <ChevronDown aria-hidden='true' className='ms-auto size-3.5 shrink-0 text-muted-foreground' />
                </CollapsibleTrigger>
            </h3>
            <CollapsibleContent>
                <div className='grid grid-cols-2 gap-3.5 border-t border-border p-3.5'>
                    <FormField label='Font' htmlFor={getId('font')} className='col-span-2'>
                        <OptionSelect
                            id={getId('font')}
                            options={FONT_SELECT_OPTIONS}
                            value={badge.googleFont.trim() ? '' : badge.font}
                            placeholder={badge.googleFont.trim() ? 'Set by Google Fonts' : undefined}
                            onValueChange={handleFontChange}
                        />
                    </FormField>
                    <FormField label='Google Fonts' {...getFieldProps('googleFont', 'Replaces the font')}>
                        <Input
                            placeholder='Roboto'
                            {...getInputProps('googleFont', true)}
                            {...register('googleFont', { onChange: handleGoogleFontChange })}
                        />
                    </FormField>
                    <FormField label='Font size' {...getFieldProps('fontSize', 'Empty is half the height')}>
                        <Input
                            type='number'
                            inputMode='numeric'
                            min={IMAGE_RULE.FONT_SIZE_MIN}
                            max={IMAGE_RULE.FONT_SIZE_MAX}
                            placeholder='Auto'
                            className='font-mono'
                            {...getInputProps('fontSize', true)}
                            {...register('fontSize', {
                                setValueAs: readOptionalNumber,
                                onChange: () => saveValidField('fontSize', ({ fontSize }) => ({ fontSize })),
                            })}
                        />
                    </FormField>
                    <FormField label='Icon' htmlFor={getId('icon')}>
                        <OptionSelect id={getId('icon')} options={ICON_SELECT_OPTIONS} value={badge.icon} onValueChange={handleIconChange} />
                    </FormField>
                    <FormField label='Icon size' {...getFieldProps('iconSize', 'Empty is 1.2 × the font size')}>
                        <Input
                            type='number'
                            inputMode='numeric'
                            min={1}
                            max={IMAGE_RULE.ICON_SIZE_MAX}
                            placeholder='Auto'
                            className='font-mono'
                            {...getInputProps('iconSize', true)}
                            {...register('iconSize', {
                                setValueAs: readOptionalNumber,
                                onChange: () => saveValidField('iconSize', ({ iconSize }) => ({ iconSize })),
                            })}
                        />
                    </FormField>
                    <FormField label='Icon URL' className='col-span-2' {...getFieldProps('iconUrl', 'Replaces the icon')}>
                        <Input
                            inputMode='url'
                            placeholder='https://example.com/icon.svg'
                            {...getInputProps('iconUrl', true)}
                            {...register('iconUrl', { onChange: () => saveValidField('iconUrl', ({ iconUrl }) => ({ iconUrl })) })}
                        />
                    </FormField>
                    {COLOR_FIELDS.map(({ name, label, pickerLabel, screenLabel }) => (
                        <FormField key={name} label={label} htmlFor={getId(name)} className='col-span-2'>
                            <div className='flex items-center gap-1.5'>
                                <HexColorInput
                                    id={getId(name)}
                                    label={label}
                                    pickerLabel={pickerLabel}
                                    value={badge[name]}
                                    onPreview={handleColorChange(name)}
                                    onCommit={handleColorChange(name)}
                                    className='flex-1'
                                />
                                <ScreenColorButton label={screenLabel} onPick={handleColorChange(name)} />
                            </div>
                        </FormField>
                    ))}
                    <FormField label='Tailwind classes' className='col-span-2' {...getFieldProps('tailwind')}>
                        <Input
                            placeholder='rounded-lg shadow-md'
                            className='font-mono'
                            {...getInputProps('tailwind')}
                            {...register('tailwind', { onChange: () => saveValidField('tailwind', ({ tailwind }) => ({ tailwind })) })}
                        />
                    </FormField>
                    <FormField label='Custom CSS (JSON)' className='col-span-2' {...getFieldProps('css')}>
                        <Textarea
                            rows={2}
                            placeholder='{"borderRadius": "10px"}'
                            className='font-mono'
                            {...getInputProps('css')}
                            {...register('css', { onChange: () => saveValidField('css', ({ css }) => ({ css })) })}
                        />
                    </FormField>
                </div>
            </CollapsibleContent>
        </Collapsible>
    )
}
