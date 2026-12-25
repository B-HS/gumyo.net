import { roundCoordinate } from '@entities/keyboard-studio/kle/geometry'
import {
    cloneKey,
    createDefaultKey,
    createDefaultMetadata,
    createEmptyLabelSlots,
    LABEL_SLOT_COUNT,
    toLabelSlots,
} from '@entities/keyboard-studio/kle/key'
import { DEFAULT_ALIGNMENT, LABEL_MAP } from '@entities/keyboard-studio/kle/label-map.constant'
import type { KleKey, KleKeyboard } from '@entities/keyboard-studio/kle/types'

export const MAX_KEY_COUNT = 1_000
export const KEY_LIMIT_MESSAGE = 'Layouts are limited to 1,000 keys'

export const MAX_GEOMETRY_U = 10_000
export const GEOMETRY_LIMIT_MESSAGE = 'Key positions and sizes are limited to 10,000 units'

export class LayoutLimitError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'LayoutLimitError'
    }
}

export const exceedsGeometryLimit = (key: KleKey) =>
    [key.x, key.y, key.width, key.height, key.x2, key.y2, key.width2, key.height2, key.rotationX, key.rotationY].some(
        (value) => Math.abs(roundCoordinate(value)) > MAX_GEOMETRY_U,
    )

type UnknownRecord = Record<string, unknown>

const isRecord = (value: unknown): value is UnknownRecord => typeof value === 'object' && value !== null && !Array.isArray(value)

const asNumber = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined)

const asString = (value: unknown) => (typeof value === 'string' ? value : undefined)

const asBoolean = (value: unknown) => (typeof value === 'boolean' ? value : undefined)

const asOptionalNumberArray = (value: unknown) => (Array.isArray(value) ? value.map((entry) => asNumber(entry) ?? null) : undefined)

const remapByAlignment = <TValue>(items: readonly (TValue | null | undefined)[], alignment: number) => {
    const result: (TValue | null)[] = createEmptyLabelSlots()
    const mapping = LABEL_MAP[alignment]
    if (!mapping) return result
    for (let index = 0; index < items.length && index < LABEL_SLOT_COUNT; index++) {
        const value = items[index]
        const target = mapping[index]
        if (value && target !== -1) result[target] = value
    }
    return result
}

const parseMetadata = (raw: UnknownRecord) => {
    const meta = createDefaultMetadata()
    const author = asString(raw.author)
    if (author) meta.author = author
    const backcolor = asString(raw.backcolor)
    if (backcolor) meta.backcolor = backcolor
    if (isRecord(raw.background)) {
        meta.background = { name: asString(raw.background.name) ?? '', style: asString(raw.background.style) ?? '' }
    }
    const name = asString(raw.name)
    if (name) meta.name = name
    const notes = asString(raw.notes)
    if (notes) meta.notes = notes
    const radii = asString(raw.radii)
    if (radii) meta.radii = radii
    const switchBrand = asString(raw.switchBrand)
    if (switchBrand) meta.switchBrand = switchBrand
    const switchMount = asString(raw.switchMount)
    if (switchMount) meta.switchMount = switchMount
    const switchType = asString(raw.switchType)
    if (switchType) meta.switchType = switchType
    return meta
}

export const parseKle = (rows: unknown): KleKeyboard => {
    if (!Array.isArray(rows)) throw new Error('KLE data must be an array of rows')

    const keys: KleKey[] = []
    let meta = createDefaultMetadata()
    const current = createDefaultKey()
    let alignment = DEFAULT_ALIGNMENT

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row: unknown = rows[rowIndex]
        if (Array.isArray(row)) {
            for (let itemIndex = 0; itemIndex < row.length; itemIndex++) {
                const item: unknown = row[itemIndex]
                if (typeof item === 'string') {
                    if (keys.length >= MAX_KEY_COUNT) throw new LayoutLimitError(KEY_LIMIT_MESSAGE)
                    const key = cloneKey(current)
                    key.width2 = current.width2 === 0 ? current.width : current.width2
                    key.height2 = current.height2 === 0 ? current.height : current.height2
                    if (exceedsGeometryLimit(key)) throw new LayoutLimitError(GEOMETRY_LIMIT_MESSAGE)
                    key.labels = remapByAlignment(item.split('\n'), alignment)
                    key.textSize = remapByAlignment(key.textSize, alignment)
                    key.textColor = toLabelSlots(key.textColor)
                    for (let position = 0; position < LABEL_SLOT_COUNT; position++) {
                        if (!key.labels[position]) {
                            key.textSize[position] = null
                            key.textColor[position] = null
                        }
                        if (key.textSize[position] === key.defaults.textSize) key.textSize[position] = null
                        if (key.textColor[position] === key.defaults.textColor) key.textColor[position] = null
                    }
                    keys.push(key)

                    current.x += current.width
                    current.width = 1
                    current.height = 1
                    current.x2 = 0
                    current.y2 = 0
                    current.width2 = 0
                    current.height2 = 0
                    current.nub = false
                    current.stepped = false
                    current.decal = false
                } else if (isRecord(item)) {
                    const hasRotation = item.r != null || item.rx != null || item.ry != null
                    if (itemIndex !== 0 && hasRotation) throw new Error('KLE rotation can only be specified on the first key in a row')

                    const rotationAngle = asNumber(item.r)
                    if (rotationAngle != null) current.rotationAngle = rotationAngle
                    const rotationOriginX = asNumber(item.rx)
                    if (rotationOriginX != null) {
                        current.rotationX = rotationOriginX
                        current.x = current.rotationX
                        current.y = current.rotationY
                    }
                    const rotationOriginY = asNumber(item.ry)
                    if (rotationOriginY != null) {
                        current.rotationY = rotationOriginY
                        current.x = current.rotationX
                        current.y = current.rotationY
                    }
                    const nextAlignment = asNumber(item.a)
                    if (nextAlignment != null) alignment = nextAlignment
                    const primaryFontSize = asNumber(item.f)
                    if (primaryFontSize) {
                        current.defaults.textSize = primaryFontSize
                        current.textSize = []
                    }
                    const secondaryFontSize = asNumber(item.f2)
                    if (secondaryFontSize)
                        for (let position = 1; position < LABEL_SLOT_COUNT; position++) current.textSize[position] = secondaryFontSize
                    const fontSizeArray = asOptionalNumberArray(item.fa)
                    if (fontSizeArray) current.textSize = fontSizeArray
                    const profile = asString(item.p)
                    if (profile) current.profile = profile
                    const capColor = asString(item.c)
                    if (capColor) current.color = capColor
                    const textColorSpec = asString(item.t)
                    if (textColorSpec) {
                        const parts = textColorSpec.split('\n')
                        if (parts[0] !== '') current.defaults.textColor = parts[0]
                        current.textColor = remapByAlignment(parts, alignment)
                    }
                    const offsetX = asNumber(item.x)
                    if (offsetX) current.x += offsetX
                    const offsetY = asNumber(item.y)
                    if (offsetY) current.y += offsetY
                    const keyWidth = asNumber(item.w)
                    if (keyWidth) {
                        current.width = keyWidth
                        current.width2 = keyWidth
                    }
                    const keyHeight = asNumber(item.h)
                    if (keyHeight) {
                        current.height = keyHeight
                        current.height2 = keyHeight
                    }
                    const secondaryX = asNumber(item.x2)
                    if (secondaryX) current.x2 = secondaryX
                    const secondaryY = asNumber(item.y2)
                    if (secondaryY) current.y2 = secondaryY
                    const secondaryWidth = asNumber(item.w2)
                    if (secondaryWidth) current.width2 = secondaryWidth
                    const secondaryHeight = asNumber(item.h2)
                    if (secondaryHeight) current.height2 = secondaryHeight
                    const nub = asBoolean(item.n)
                    if (nub) current.nub = nub
                    const stepped = asBoolean(item.l)
                    if (stepped) current.stepped = stepped
                    const decal = asBoolean(item.d)
                    if (decal) current.decal = decal
                    if (item.g != null) {
                        const ghost = asBoolean(item.g)
                        if (ghost != null) current.ghost = ghost
                    }
                    const switchMount = asString(item.sm)
                    if (switchMount !== undefined) current.sm = switchMount
                    const switchBrand = asString(item.sb)
                    if (switchBrand !== undefined) current.sb = switchBrand
                    const switchType = asString(item.st)
                    if (switchType !== undefined) current.st = switchType
                    const switchRotation = asNumber(item._r)
                    if (switchRotation != null) current.switchRotation = switchRotation
                    const stabRotation = asNumber(item._rs)
                    if (stabRotation != null) current.stabRotation = stabRotation
                } else {
                    throw new Error('KLE row items must be strings or property objects')
                }
            }

            current.y += 1
            current.x = current.rotationX
        } else if (isRecord(row)) {
            if (rowIndex !== 0) throw new Error('KLE metadata must be the first element')
            meta = parseMetadata(row)
        } else {
            throw new Error('KLE rows must be arrays or a leading metadata object')
        }
    }

    return { meta, keys }
}

export const parseKleText = (text: string) => {
    let parsed: unknown
    try {
        parsed = JSON.parse(text)
    } catch {
        try {
            parsed = JSON.parse(`[${text}]`)
        } catch (error) {
            return { ok: false as const, error: error instanceof Error ? error.message : 'Invalid KLE JSON' }
        }
    }
    try {
        return { ok: true as const, keyboard: parseKle(parsed) }
    } catch (error) {
        return { ok: false as const, error: error instanceof Error ? error.message : 'Invalid KLE layout' }
    }
}
