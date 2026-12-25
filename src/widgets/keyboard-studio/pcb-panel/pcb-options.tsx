import { type FC, useId } from 'react'
import type { DiodeKind, PcbOptions as PcbOptionValues, SwitchMount } from '@entities/keyboard-studio/pcb/types'
import { NumberField } from '@features/keyboard-studio/number-field/number-field'
import type { PcbLayers } from '@features/keyboard-studio/pcb-drawing/pcb-drawing'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect, type OptionSelectOption } from '@shared/ui/option-select'
import { Section } from '@shared/ui/section'
import { SwitchField } from '@shared/ui/switch-field'

export type PcbOptionsProps = {
    options: PcbOptionValues
    layers: PcbLayers
    onOptionsChange: (changes: Partial<PcbOptionValues>) => void
    onLayersChange: (changes: Partial<PcbLayers>) => void
}

const CONTENT_CLASS_NAME = 'gap-3 p-3.5'
const OFFSET_FIELD = { min: -15, max: 15, step: 0.1, unit: 'mm' } as const

const SWITCH_MOUNT_OPTIONS: readonly OptionSelectOption<SwitchMount>[] = [
    { value: 'solder', label: 'Solder (THT pins)' },
    { value: 'hotswap', label: 'Hotswap (Kailh socket)' },
]

const DIODE_OPTIONS: readonly OptionSelectOption<DiodeKind>[] = [
    { value: 'do-35', label: 'DO-35 THT' },
    { value: 'sod-123', label: 'SOD-123 SMD' },
]

const SWITCH_ROTATIONS = [0, 90, 180, 270] as const
const ROTATION_OPTIONS = SWITCH_ROTATIONS.map((rotation) => ({ value: String(rotation), label: `${rotation}°` }))

export const PcbOptions: FC<PcbOptionsProps> = ({ options, layers, onOptionsChange, onLayersChange }) => {
    const id = useId()

    const handleRotationChange = (value: string) => {
        const switchRotation = SWITCH_ROTATIONS.find((rotation) => String(rotation) === value)
        if (switchRotation !== undefined) onOptionsChange({ switchRotation })
    }

    return (
        <>
            <Section title='Footprints' contentClassName={CONTENT_CLASS_NAME}>
                <FormField label='Switch mount' htmlFor={`${id}-mount`}>
                    <OptionSelect
                        id={`${id}-mount`}
                        options={SWITCH_MOUNT_OPTIONS}
                        value={options.switchMount}
                        onValueChange={(switchMount) => onOptionsChange({ switchMount })}
                    />
                </FormField>
                <FormField label='Diode' htmlFor={`${id}-diode`}>
                    <OptionSelect
                        id={`${id}-diode`}
                        options={DIODE_OPTIONS}
                        value={options.diode}
                        onValueChange={(diode) => onOptionsChange({ diode })}
                    />
                </FormField>
                <SwitchField
                    id={`${id}-back`}
                    label='Diodes on back'
                    checked={options.diodesOnBack}
                    onCheckedChange={(diodesOnBack) => onOptionsChange({ diodesOnBack })}
                />
                <div className='grid grid-cols-2 gap-3'>
                    <NumberField
                        {...OFFSET_FIELD}
                        label='Diode offset X'
                        value={options.diodeOffsetXMm}
                        onCommit={(diodeOffsetXMm) => onOptionsChange({ diodeOffsetXMm })}
                    />
                    <NumberField
                        {...OFFSET_FIELD}
                        label='Diode offset Y'
                        value={options.diodeOffsetYMm}
                        onCommit={(diodeOffsetYMm) => onOptionsChange({ diodeOffsetYMm })}
                    />
                </div>
                <SwitchField
                    id={`${id}-stabilizer`}
                    label='Stabilizer footprints'
                    checked={options.stabFootprints}
                    onCheckedChange={(stabFootprints) => onOptionsChange({ stabFootprints })}
                />
                <FormField label='Switch rotation' htmlFor={`${id}-rotation`}>
                    <OptionSelect
                        id={`${id}-rotation`}
                        options={ROTATION_OPTIONS}
                        value={String(options.switchRotation)}
                        onValueChange={handleRotationChange}
                    />
                </FormField>
            </Section>
            <Section title='Preview layers' contentClassName={CONTENT_CLASS_NAME}>
                <SwitchField
                    id={`${id}-ratsnest`}
                    label='Show ratsnest'
                    checked={layers.hasRatsnest}
                    onCheckedChange={(hasRatsnest) => onLayersChange({ hasRatsnest })}
                />
                <SwitchField
                    id={`${id}-references`}
                    label='Show references'
                    checked={layers.hasReferences}
                    onCheckedChange={(hasReferences) => onLayersChange({ hasReferences })}
                />
                <SwitchField
                    id={`${id}-matrix`}
                    label='Show matrix'
                    checked={layers.hasMatrix}
                    onCheckedChange={(hasMatrix) => onLayersChange({ hasMatrix })}
                />
            </Section>
        </>
    )
}
