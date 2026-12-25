import { type FC, useId } from 'react'
import { ROTARY_ENCODER_SM } from '@entities/keyboard-studio/kle/encoder'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { sharedValue } from '@shared/keyboard-studio/lib/kle-field'
import { SwitchField } from '@shared/ui/switch-field'

type KeyFlagsFieldsProps = {
    selectedKeys: KleKey[]
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

const FLAG_FIELDS = [
    { id: 'ghost', label: 'Ghost', get: (key: KleKey) => key.ghost, set: (key: KleKey, ghost: boolean) => ({ ...key, ghost }) },
    { id: 'stepped', label: 'Stepped', get: (key: KleKey) => key.stepped, set: (key: KleKey, stepped: boolean) => ({ ...key, stepped }) },
    { id: 'nub', label: 'Homing nub', get: (key: KleKey) => key.nub, set: (key: KleKey, nub: boolean) => ({ ...key, nub }) },
    { id: 'decal', label: 'Decal', get: (key: KleKey) => key.decal, set: (key: KleKey, decal: boolean) => ({ ...key, decal }) },
    {
        id: 'encoder',
        label: 'Rotary encoder',
        get: (key: KleKey) => key.sm === ROTARY_ENCODER_SM,
        set: (key: KleKey, isEncoder: boolean) => ({ ...key, sm: isEncoder ? ROTARY_ENCODER_SM : '' }),
    },
] as const

export const KeyFlagsFields: FC<KeyFlagsFieldsProps> = ({ selectedKeys, onUpdateSelected }) => {
    const fieldId = useId()

    return (
        <div className='grid grid-cols-2 gap-x-4 gap-y-3'>
            {FLAG_FIELDS.map((field) => {
                const isOn = sharedValue(selectedKeys.map(field.get))

                return (
                    <SwitchField
                        key={field.id}
                        id={`${fieldId}-${field.id}`}
                        label={
                            <span>
                                {field.label}
                                {isOn === null ? <span className='text-2xs font-normal text-muted-foreground'> mixed</span> : null}
                            </span>
                        }
                        checked={isOn === true}
                        onCheckedChange={(isChecked) => onUpdateSelected((key) => field.set(key, isChecked))}
                        fieldClassName='gap-2 last:col-span-2'
                    />
                )
            })}
        </div>
    )
}
