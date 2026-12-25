import type { KleKey, KleMetadata } from '@entities/keyboard-studio/kle/types'

export const LABEL_SLOT_COUNT = 12
export const DEFAULT_KEY_COLOR = '#cccccc'
export const DEFAULT_BACK_COLOR = '#eeeeee'
export const DEFAULT_TEXT_COLOR = '#000000'
export const DEFAULT_TEXT_SIZE = 3

export const createEmptyLabelSlots = () => new Array<null>(LABEL_SLOT_COUNT).fill(null)

export const toLabelSlots = <TValue>(values: readonly (TValue | null | undefined)[]) =>
    Array.from({ length: LABEL_SLOT_COUNT }, (_, index) => values[index] ?? null)

export const createDefaultKey = (): KleKey => ({
    color: DEFAULT_KEY_COLOR,
    labels: createEmptyLabelSlots(),
    textColor: createEmptyLabelSlots(),
    textSize: createEmptyLabelSlots(),
    defaults: { textColor: DEFAULT_TEXT_COLOR, textSize: DEFAULT_TEXT_SIZE },
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    x2: 0,
    y2: 0,
    width2: 1,
    height2: 1,
    rotationX: 0,
    rotationY: 0,
    rotationAngle: 0,
    decal: false,
    ghost: false,
    stepped: false,
    nub: false,
    profile: '',
    sm: '',
    sb: '',
    st: '',
    switchRotation: 0,
    stabRotation: 0,
})

export const cloneKey = (key: KleKey): KleKey => ({
    ...key,
    labels: [...key.labels],
    textColor: [...key.textColor],
    textSize: [...key.textSize],
    defaults: { ...key.defaults },
})

export const createDefaultMetadata = (): KleMetadata => ({
    author: '',
    backcolor: DEFAULT_BACK_COLOR,
    background: null,
    name: '',
    notes: '',
    radii: '',
    switchBrand: '',
    switchMount: '',
    switchType: '',
})
