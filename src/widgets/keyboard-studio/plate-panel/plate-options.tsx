import { type FC, useId } from 'react'
import { type PlateOptions as PlateOptionValues, SWITCH_CUTOUT_DEFAULTS } from '@entities/keyboard-studio/plate/types'
import { NumberField } from '@features/keyboard-studio/number-field/number-field'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { Section } from '@shared/ui/section'
import {
    CUTOUT_OPTIONS,
    KERF_FIELD,
    MARGIN_FIELD,
    RADIUS_FIELD,
    SIZE_FIELD,
    STABILIZER_OPTIONS,
    THICKNESS_FIELD,
} from '@widgets/keyboard-studio/plate-panel/plate-option.constant'

export type PlateOptionsProps = {
    options: PlateOptionValues
    onChange: (changes: Partial<PlateOptionValues>) => void
}

const CONTENT_CLASS_NAME = 'gap-3 p-3.5'
const GRID_CLASS_NAME = 'grid grid-cols-2 gap-3'

export const PlateOptions: FC<PlateOptionsProps> = ({ options, onChange }) => {
    const cutoutId = useId()
    const stabilizerId = useId()
    const switchDefaults = SWITCH_CUTOUT_DEFAULTS[options.cutout]

    return (
        <>
            <Section title='Cutout' contentClassName={CONTENT_CLASS_NAME}>
                <FormField label='Switch type' htmlFor={cutoutId}>
                    <OptionSelect id={cutoutId} options={CUTOUT_OPTIONS} value={options.cutout} onValueChange={(cutout) => onChange({ cutout })} />
                </FormField>
                <div className={GRID_CLASS_NAME}>
                    <NumberField
                        {...SIZE_FIELD}
                        label='Width'
                        value={options.switchCutoutWidth}
                        placeholder={switchDefaults.width.toFixed(SIZE_FIELD.fractionDigits)}
                        onCommit={(switchCutoutWidth) => onChange({ switchCutoutWidth })}
                        onClear={() => onChange({ switchCutoutWidth: null })}
                    />
                    <NumberField
                        {...SIZE_FIELD}
                        label='Height'
                        value={options.switchCutoutHeight}
                        placeholder={switchDefaults.height.toFixed(SIZE_FIELD.fractionDigits)}
                        onCommit={(switchCutoutHeight) => onChange({ switchCutoutHeight })}
                        onClear={() => onChange({ switchCutoutHeight: null })}
                    />
                    <NumberField {...KERF_FIELD} label='Kerf' value={options.kerf} onCommit={(kerf) => onChange({ kerf })} />
                </div>
            </Section>
            <Section title='Stabilizer' contentClassName={CONTENT_CLASS_NAME}>
                <FormField label='Style' htmlFor={stabilizerId}>
                    <OptionSelect
                        id={stabilizerId}
                        options={STABILIZER_OPTIONS}
                        value={options.stabilizer}
                        onValueChange={(stabilizer) => onChange({ stabilizer })}
                    />
                </FormField>
            </Section>
            <Section title='Outline' contentClassName={CONTENT_CLASS_NAME}>
                <div className={GRID_CLASS_NAME}>
                    <NumberField
                        {...MARGIN_FIELD}
                        label='Edge margin X'
                        value={options.edgeMarginX}
                        onCommit={(edgeMarginX) => onChange({ edgeMarginX })}
                    />
                    <NumberField
                        {...MARGIN_FIELD}
                        label='Edge margin Y'
                        value={options.edgeMarginY}
                        onCommit={(edgeMarginY) => onChange({ edgeMarginY })}
                    />
                    <NumberField
                        {...RADIUS_FIELD}
                        label='Corner radius'
                        value={options.cornerRadius}
                        onCommit={(cornerRadius) => onChange({ cornerRadius })}
                    />
                </div>
            </Section>
            <Section title='Material' contentClassName={CONTENT_CLASS_NAME}>
                <div className={GRID_CLASS_NAME}>
                    <NumberField {...THICKNESS_FIELD} label='Thickness' value={options.thickness} onCommit={(thickness) => onChange({ thickness })} />
                </div>
            </Section>
        </>
    )
}
