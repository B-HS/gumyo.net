import { z } from 'zod'
import { FONT_WEIGHTS, LOCAL_FONTS } from '@shared/badge/constants/font-options'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'
import { IMAGE_RULE } from '@shared/badge/constants/image-rule'
import { normalizeHexColor } from '@shared/lib/hex-color'

const { SIDE_MIN, SIDE_MAX, TEXT_MAX, FONT_SIZE_MIN, FONT_SIZE_MAX, ICON_SIZE_MAX } = IMAGE_RULE

const CORNERS = ['square', 'rounded', 'pill'] as const
const ICON_SIZE_MIN = 1
const GOOGLE_FONT_PATTERN = /^[a-z\d -]{0,100}$/i
const GENERIC_FONT_NAMES: readonly string[] = [
    'serif',
    'sans-serif',
    'monospace',
    'cursive',
    'fantasy',
    'system-ui',
    'ui-serif',
    'ui-sans-serif',
    'ui-monospace',
    'ui-rounded',
    'emoji',
    'math',
    'fangsong',
]
const HTTP_URL_PATTERN = /^https?:\/\//i

const createWholeNumberSchema = (min: number, max: number) => {
    const message = `Enter a whole number from ${min} to ${max}`

    return z.int(message).min(min, message).max(max, message)
}

const isHttpUrl = (value: string) => HTTP_URL_PATTERN.test(value) && URL.canParse(value)

const isCssObject = (value: string) => {
    try {
        return z.record(z.string(), z.unknown()).safeParse(JSON.parse(value)).success
    } catch {
        return false
    }
}

const sideSchema = createWholeNumberSchema(SIDE_MIN, SIDE_MAX)
const colorSchema = z.string().refine((value) => normalizeHexColor(value) === value, 'Enter a color such as #007aff')

export const badgeSchema = z.object({
    id: z.string().min(1),
    text: z.string().max(TEXT_MAX, `Use ${TEXT_MAX} characters or fewer`),
    icon: z.string().refine((value) => !value || ICON_OPTIONS.some((option) => option.value === value), 'Choose an icon from the list'),
    iconUrl: z.string().refine((value) => !value || isHttpUrl(value), 'Enter an address that starts with https:// or http://'),
    iconSize: createWholeNumberSchema(ICON_SIZE_MIN, ICON_SIZE_MAX).nullable(),
    font: z.string().refine((value) => LOCAL_FONTS.some(({ name }) => name === value), 'Choose a font from the list'),
    googleFont: z
        .string()
        .regex(GOOGLE_FONT_PATTERN, 'Use up to 100 English letters, numbers, spaces and hyphens')
        .refine((value) => !GENERIC_FONT_NAMES.includes(value.trim().toLowerCase()), 'Enter a font name such as Roboto'),
    fontSize: createWholeNumberSchema(FONT_SIZE_MIN, FONT_SIZE_MAX).nullable(),
    fontWeight: z.number().refine((value) => FONT_WEIGHTS.includes(value), 'Choose a weight from 100 to 900'),
    color: colorSchema,
    backgroundColor: colorSchema,
    width: sideSchema,
    height: sideSchema,
    corner: z.enum(CORNERS),
    tailwind: z.string(),
    css: z.string().refine((value) => !value || isCssObject(value), 'Enter a JSON object such as {"opacity": 0.9}'),
})

export type Badge = z.infer<typeof badgeSchema>
