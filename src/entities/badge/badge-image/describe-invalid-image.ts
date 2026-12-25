import { FONT_WEIGHTS } from '@shared/badge/constants/font-options'
import { IMAGE_RULE, isDrawable } from '@shared/badge/constants/image-rule'

type InvalidField = { field: string; message: string }

const { SIDE_MIN, SIDE_MAX, TEXT_MAX, FONT_SIZE_MIN, FONT_SIZE_MAX, MAX_PIXELS } = IMAGE_RULE

const DEFAULT_FONT_WEIGHT = 400
const DEFAULT_COLOR = '#000000'
const DEFAULT_BACKGROUND_COLOR = '#ffffff'
const HEX_COLOR_PATTERN = /^#(?:[\da-f]{3}|[\da-f]{6})$/i
const COLOR_NAMES = [
    'black',
    'white',
    'red',
    'green',
    'blue',
    'yellow',
    'cyan',
    'magenta',
    'gray',
    'grey',
    'orange',
    'pink',
    'purple',
    'brown',
    'transparent',
]
const FORMAT_PATTERN = /^(?:png|svg)$/
const SCALE_PATTERN = /^0*[1-3]$/
const ICON_SIDE_MAX = Math.floor(Math.sqrt(MAX_PIXELS))

const UNKNOWN_REASON: InvalidField = {
    field: 'request',
    message: 'The image cannot be drawn with these values. Simpler tailwind or css values may help',
}

const createProblem = (isInvalid: boolean, field: string, message: string): readonly InvalidField[] => (isInvalid ? [{ field, message }] : [])

const readInteger = (value: string | null) => {
    const number = Number.parseInt(value ?? '', 10)

    return Number.isNaN(number) ? null : number
}

const describeSide = (field: string, label: string, side: number | null) => {
    if (side === null) return createProblem(true, field, `${label} is required`)

    return createProblem(side < SIDE_MIN || side > SIDE_MAX, field, `${label} must be between ${SIDE_MIN} and ${SIDE_MAX}`)
}

const describeColor = (field: string, color: string) =>
    createProblem(
        !HEX_COLOR_PATTERN.test(color) && !COLOR_NAMES.includes(color.toLowerCase()),
        field,
        'Invalid color format. Use hex (#fff or #ffffff) or CSS color name',
    )

const describePixels = (params: URLSearchParams, width: number, height: number, fontSize: number | null) => {
    const requestedIconSize = readInteger(params.get('iconSize')) ?? 0
    const size = { height, fontSize, iconSize: requestedIconSize > 0 ? requestedIconSize : null }
    const scale = params.get('format') === 'svg' ? 1 : Number(params.get('scale') ?? 1)
    const hasIcon = Boolean(params.get('icon') || (params.get('cIcon') ?? params.get('iconUrl')))

    return [
        ...createProblem(
            !isDrawable({ ...size, width, hasIcon: false }, scale),
            'width',
            `Width × height × scale × scale must be ${MAX_PIXELS} or less`,
        ),
        ...createProblem(
            !isDrawable({ ...size, width: 0, hasIcon }, scale),
            'iconSize',
            `Icon size × scale must be ${ICON_SIDE_MAX} or less. Without iconSize, the icon is 1.2 times the font size`,
        ),
    ]
}

/**
 * Lists why the hub refused to draw a badge, in the words of the former badge server. The hub alone decides what is refused.
 * @param query - the query that was sent to the hub
 */
export const describeInvalidImage = (query: string): readonly InvalidField[] => {
    const params = new URLSearchParams(query)
    const width = readInteger(params.get('width'))
    const height = readInteger(params.get('height'))
    const fontSize = readInteger(params.get('fontSize')) || null
    const fontWeight = readInteger(params.get('fontWeight')) ?? DEFAULT_FONT_WEIGHT

    const sizeProblems = [
        ...describeSide('width', 'Width', width),
        ...describeSide('height', 'Height', height),
        ...createProblem(
            fontSize !== null && (fontSize < FONT_SIZE_MIN || fontSize > FONT_SIZE_MAX),
            'fontSize',
            `Font size must be 0 (auto) or between ${FONT_SIZE_MIN} and ${FONT_SIZE_MAX}`,
        ),
        ...createProblem(!FORMAT_PATTERN.test(params.get('format') ?? 'png'), 'format', 'Format must be one of: png, svg'),
        ...createProblem(!SCALE_PATTERN.test(params.get('scale') ?? '1'), 'scale', 'Scale must be one of: 1, 2, 3'),
    ]
    const canCountPixels = sizeProblems.length === 0 && width !== null && height !== null
    const problems = [
        ...sizeProblems,
        ...createProblem([...(params.get('text') ?? '')].length > TEXT_MAX, 'text', `Text must be ${TEXT_MAX} characters or less`),
        ...createProblem(!FONT_WEIGHTS.includes(fontWeight), 'fontWeight', `Font weight must be one of: ${FONT_WEIGHTS.join(', ')}`),
        ...describeColor('color', params.get('textColor') ?? params.get('color') ?? DEFAULT_COLOR),
        ...describeColor('backgroundColor', params.get('bgColor') ?? params.get('backgroundColor') ?? DEFAULT_BACKGROUND_COLOR),
        ...(canCountPixels ? describePixels(params, width, height, fontSize) : []),
    ]

    return problems.length > 0 ? problems : [UNKNOWN_REASON]
}
