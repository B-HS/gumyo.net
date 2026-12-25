import type { FC } from 'react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { NumberField } from '@features/keyboard-studio/number-field/number-field'

type KeyRotationFieldsProps = {
    kleKey: KleKey
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

const ANGLE_STEP = 1
const ANGLE_MIN = -180
const ANGLE_MAX = 180
const ORIGIN_STEP = 0.25

export const KeyRotationFields: FC<KeyRotationFieldsProps> = ({ kleKey, onUpdateSelected }) => {
    const update = (patch: Partial<KleKey>) => onUpdateSelected((key) => ({ ...key, ...patch }))

    return (
        <div className='grid grid-cols-3 gap-3'>
            <NumberField
                label='Angle'
                value={kleKey.rotationAngle}
                step={ANGLE_STEP}
                min={ANGLE_MIN}
                max={ANGLE_MAX}
                onCommit={(rotationAngle) => update({ rotationAngle })}
            />
            <NumberField label='Origin X' value={kleKey.rotationX} step={ORIGIN_STEP} onCommit={(rotationX) => update({ rotationX })} />
            <NumberField label='Origin Y' value={kleKey.rotationY} step={ORIGIN_STEP} onCommit={(rotationY) => update({ rotationY })} />
        </div>
    )
}
