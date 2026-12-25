import { KLE_PRESETS } from '@entities/keyboard-studio/kle/presets'
import { KleKey, KleKeyboard } from '@entities/keyboard-studio/kle/types'

export const makeKey = (overrides: Partial<KleKey> = {}): KleKey => ({
    color: '#cccccc',
    labels: [],
    textColor: [],
    textSize: [],
    defaults: { textColor: '#000000', textSize: 3 },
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
    ...overrides,
})

export const makeKeyboard = (keys: KleKey[]): KleKeyboard => ({
    meta: {
        author: '',
        backcolor: '#eeeeee',
        background: null,
        name: '',
        notes: '',
        radii: '',
        switchBrand: '',
        switchMount: '',
        switchType: '',
    },
    keys,
})

export const findPreset = (id: string) => {
    const preset = KLE_PRESETS.find((entry) => entry.id === id)
    if (!preset) throw new Error(`missing preset ${id}`)
    return preset
}
