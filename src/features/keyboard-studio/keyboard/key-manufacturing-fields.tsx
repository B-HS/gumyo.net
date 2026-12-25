import { type FC, useId } from 'react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { sharedValue } from '@shared/keyboard-studio/lib/kle-field'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type KeyManufacturingFieldsProps = {
    selectedKeys: KleKey[]
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

const ORIENTATION_OPTIONS = ['0', '90', '180', '270'].map((angle) => ({ value: angle, label: `${angle} deg` }))

const ORIENTATION_FIELDS = [
    { id: 'switchRotation', label: 'Switch orientation' },
    { id: 'stabRotation', label: 'Stabilizer orientation' },
] as const

export const KeyManufacturingFields: FC<KeyManufacturingFieldsProps> = ({ selectedKeys, onUpdateSelected }) => {
    const fieldId = useId()

    return (
        <div className='grid grid-cols-2 gap-3'>
            {ORIENTATION_FIELDS.map(({ id, label }) => {
                const angle = sharedValue(selectedKeys.map((key) => key[id]))

                return (
                    <FormField key={id} label={label} htmlFor={`${fieldId}-${id}`}>
                        <OptionSelect
                            id={`${fieldId}-${id}`}
                            options={ORIENTATION_OPTIONS}
                            value={angle === null ? '' : String(angle)}
                            placeholder={angle === null ? 'mixed' : undefined}
                            onValueChange={(nextAngle) => onUpdateSelected((key) => ({ ...key, [id]: Number(nextAngle) }))}
                        />
                    </FormField>
                )
            })}
        </div>
    )
}
