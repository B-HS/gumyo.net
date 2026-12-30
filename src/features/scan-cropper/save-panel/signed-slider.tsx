import type { FC } from 'react'
import { LabeledSlider, type LabeledSliderProps } from '@shared/ui/labeled-slider'
import { formatSigned } from '@features/scan-cropper/save-panel/adjustment-controls'

export type SignedSliderProps = Pick<LabeledSliderProps, 'label' | 'value' | 'onChange'>

const LIMIT = 100

/** Slider from -100 to 100 that shows the sign of its value. */
export const SignedSlider: FC<SignedSliderProps> = ({ label, value, onChange }) => (
    <LabeledSlider
        isFocusShownOnlyByKeyboard
        label={label}
        value={value}
        display={formatSigned(value)}
        min={-LIMIT}
        max={LIMIT}
        step={1}
        hasRangeFill={false}
        onChange={onChange}
    />
)
