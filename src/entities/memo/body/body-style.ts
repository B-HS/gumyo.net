import { z } from 'zod'
import { OPTION_COLORS } from '@entities/memo/database/database.schema'

/** The names that the hub keeps for the colors of letters, highlights and blocks. The theme decides how they look. */
export const BODY_COLORS = OPTION_COLORS
export const BODY_FONTS = ['serif', 'mono'] as const
export const BODY_FONT_SIZES = ['11px', '12px', '16px', '18px', '24px', '32px'] as const
export const BODY_ALIGNS = ['center', 'right', 'justify'] as const
export const BODY_DIRECTIONS = ['ltr', 'rtl'] as const
export const BULLET_STYLES = ['disc', 'dash'] as const
export const NUMBER_STYLES = ['alpha', 'roman'] as const

export type BodyColor = (typeof BODY_COLORS)[number]
export type BodyFont = (typeof BODY_FONTS)[number]
export type BodyFontSize = (typeof BODY_FONT_SIZES)[number]
export type BodyAlign = (typeof BODY_ALIGNS)[number]
export type BodyDirection = (typeof BODY_DIRECTIONS)[number]
export type ListStyle = (typeof BULLET_STYLES)[number] | (typeof NUMBER_STYLES)[number]

const colorSchema = z.enum(BODY_COLORS).nullable().catch(null)
const fontSchema = z.enum(BODY_FONTS).nullable().catch(null)
const sizeSchema = z.enum(BODY_FONT_SIZES).nullable().catch(null)
const alignSchema = z.enum(BODY_ALIGNS).nullable().catch(null)
const directionSchema = z.enum(BODY_DIRECTIONS).nullable().catch(null)
const listStyleSchema = z
    .enum([...BULLET_STYLES, ...NUMBER_STYLES])
    .nullable()
    .catch(null)

/** What another program has set and this one does not know counts as nothing, and stays in the text. */
export const readBodyColor = (value: unknown) => colorSchema.parse(value ?? null)
export const readBodyFont = (value: unknown) => fontSchema.parse(value ?? null)
export const readBodyFontSize = (value: unknown) => sizeSchema.parse(value ?? null)
export const readBodyAlign = (value: unknown) => alignSchema.parse(value ?? null)
/** Without one the letters themselves tell in which direction a line goes. */
export const readBodyDirection = (value: unknown) => directionSchema.parse(value ?? null)
export const readListStyle = (value: unknown) => listStyleSchema.parse(value ?? null)

type StyleAttributes = Readonly<Record<string, unknown>>

const dropEmpty = (attributes: Record<string, string | null>) =>
    Object.fromEntries(Object.entries(attributes).filter((entry): entry is [string, string] => entry[1] !== null))

/** The style sheet of a body gives these their look, in the editor and on a published page. */
export const createTextAttributes = ({ color, fontFamily, fontSize }: StyleAttributes) =>
    dropEmpty({ 'data-ink': readBodyColor(color), 'data-font': readBodyFont(fontFamily), 'data-size': readBodyFontSize(fontSize) })

export const createMarkerAttributes = ({ color }: StyleAttributes) => dropEmpty({ 'data-paint': readBodyColor(color) })

export const createBlockAttributes = ({ color, background, textAlign, style, dir }: StyleAttributes) =>
    dropEmpty({
        'data-ink': readBodyColor(color),
        'data-paint': readBodyColor(background),
        'data-align': readBodyAlign(textAlign),
        'data-list-style': readListStyle(style),
        'dir': readBodyDirection(dir),
    })

const columnWidthSchema = z.number().min(0.1).max(1).nullable().catch(null)

/** The share of the row that a column takes. One without a width takes the same room as the others. */
export const createColumnStyle = (width: unknown) => {
    const share = columnWidthSchema.parse(width ?? null)
    return share === null ? undefined : { flexGrow: share * 100 }
}
