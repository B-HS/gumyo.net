import { type FC, type KeyboardEvent, useId } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { sharedValue } from '@shared/keyboard-studio/lib/kle-field'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { FormField } from '@shared/ui/form-field'
import { HexColorInput } from '@shared/ui/hex-color-input'
import { OptionSelect } from '@shared/ui/option-select'

type KeyAppearanceFieldsProps = {
    selectedKeys: KleKey[]
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
    onPreviewSelected?: (updater: ((key: KleKey) => KleKey) | null) => void
}

const TEXT_SIZE_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((size) => ({ value: size, label: size }))

const createColorUpdater = (color: string) => (key: KleKey) => ({ ...key, color })

const createTextColorUpdater = (textColor: string) => (key: KleKey) => ({ ...key, defaults: { ...key.defaults, textColor } })

const handleProfileKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isConfirmEnter(event)) event.currentTarget.blur()
}

export const KeyAppearanceFields: FC<KeyAppearanceFieldsProps> = ({ selectedKeys, onUpdateSelected, onPreviewSelected }) => {
    const fieldId = useId()

    const color = sharedValue(selectedKeys.map((key) => key.color))
    const textColor = sharedValue(selectedKeys.map((key) => key.defaults.textColor))
    const textSize = sharedValue(selectedKeys.map((key) => key.defaults.textSize))
    const profile = sharedValue(selectedKeys.map((key) => key.profile))

    const commitProfile = (text: string) => {
        const nextProfile = text.trim()
        if (nextProfile !== (profile ?? '')) onUpdateSelected((key) => ({ ...key, profile: nextProfile }))
    }

    return (
        <>
            <FormField label='Key color' htmlFor={`${fieldId}-color`}>
                <HexColorInput
                    id={`${fieldId}-color`}
                    value={color ?? ''}
                    label='Key color'
                    pickerLabel='Key color picker'
                    placeholder={color === null ? 'mixed' : undefined}
                    onPreview={(hex) => onPreviewSelected?.(createColorUpdater(hex))}
                    onCommit={(hex) => onUpdateSelected(createColorUpdater(hex))}
                />
            </FormField>
            <FormField label='Default text color' htmlFor={`${fieldId}-text-color`}>
                <HexColorInput
                    id={`${fieldId}-text-color`}
                    value={textColor ?? ''}
                    label='Default text color'
                    pickerLabel='Default text color picker'
                    placeholder={textColor === null ? 'mixed' : undefined}
                    onPreview={(hex) => onPreviewSelected?.(createTextColorUpdater(hex))}
                    onCommit={(hex) => onUpdateSelected(createTextColorUpdater(hex))}
                />
            </FormField>
            <div className='grid grid-cols-2 gap-3'>
                <FormField label='Default text size' htmlFor={`${fieldId}-text-size`}>
                    <OptionSelect
                        id={`${fieldId}-text-size`}
                        options={TEXT_SIZE_OPTIONS}
                        value={textSize === null ? '' : String(textSize)}
                        placeholder={textSize === null ? 'mixed' : undefined}
                        onValueChange={(size) => onUpdateSelected((key) => ({ ...key, defaults: { ...key.defaults, textSize: Number(size) } }))}
                    />
                </FormField>
                <FormField label='Profile' htmlFor={`${fieldId}-profile`}>
                    <Input
                        key={profile}
                        id={`${fieldId}-profile`}
                        defaultValue={profile ?? ''}
                        placeholder={profile === null ? 'mixed' : 'e.g. DSA'}
                        autoComplete='off'
                        spellCheck={false}
                        onBlur={(event) => commitProfile(event.target.value)}
                        onKeyDown={handleProfileKeyDown}
                    />
                </FormField>
            </div>
        </>
    )
}
