import type { FC } from 'react'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { KeyLegendFace } from '@features/keyboard-studio/keyboard/key-legend-face'

type KeyLegendGridProps = {
    kleKey: KleKey
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
    onPreviewSelected?: (updater: ((key: KleKey) => KleKey) | null) => void
}

const TOP_FACE_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const FRONT_FACE_SLOTS = [9, 10, 11]

export const KeyLegendGrid: FC<KeyLegendGridProps> = (props) => (
    <>
        <KeyLegendFace {...props} title='Top face' slots={TOP_FACE_SLOTS} />
        <KeyLegendFace {...props} title='Front face' slots={FRONT_FACE_SLOTS} className='*:border-b-0' />
    </>
)
