type ClipArea = {
    left: number
    top: number
    right: number
    bottom: number
}

type TextVisibility = {
    opacity: number
    clip: ClipArea
    positionedClip: ClipArea
    hasTextBackground: boolean
    isReadable: boolean
}

const READABLE_FONT_SIZE_MIN_PX = 2
const VISIBLE_BOX_SIZE_MIN_PX = 2
const VISIBLE_TEXT_WIDTH_MIN_PX = 1
const VISIBLE_OPACITY_MIN = 0.1

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const BOXLESS_DISPLAYS = ['inline', 'contents']
const SCROLLABLE_OVERFLOWS = ['auto', 'scroll']
const CLIPPED_OVERFLOWS = ['hidden', 'clip', ...SCROLLABLE_OVERFLOWS]
const HIDDEN_VISIBILITIES = ['hidden', 'collapse']
const INVISIBLE_PAINTS = ['none', 'transparent']

const NO_EFFECT_VALUES = ['', 'none', 'auto']
const TEXT_MASK_PROPERTY = '-webkit-text-security'
const MASKING_PROPERTIES = ['clip', 'clip-path', 'mask-image', '-webkit-mask-box-image-source']
const CONTAINING_BLOCK_PROPERTIES = [
    'transform',
    'translate',
    'rotate',
    'scale',
    'perspective',
    'filter',
    'backdrop-filter',
    'contain',
    'will-change',
]

const FORM_VALUE_SELECTOR = 'textarea, option'
const CHOSEN_OPTION_SELECTOR = 'option:checked'

const DOCUMENT_TIMELINE_PATTERN = /^(?:(?:auto|none)(?:, |$))*$/
const PAINT_CONTAINMENT_PATTERN = /paint|strict|content/
const FILTER_OPACITY_PATTERN = /opacity\(([^)]+)\)/g
const COLOR_PATTERN = /\b[a-z]+\([^()]*\)|url\(/g
const COLOR_ALPHA_PATTERN = /^rgba\(.*,\s*([\d.e-]+)\)$|\/\s*([\d.e-]+|none)\)$/

const isPaintVisible = (paint: string, opacity: number) => {
    if (INVISIBLE_PAINTS.includes(paint)) return false
    return (paint.match(COLOR_PATTERN) ?? [paint]).some((color) => {
        const alpha = COLOR_ALPHA_PATTERN.exec(color)
        return opacity * (alpha ? Number.parseFloat(alpha[1] ?? alpha[2]) : 1) >= VISIBLE_OPACITY_MIN
    })
}

const clipAxis = (overflow: string, clipStart: number, clipEnd: number, boxStart: number, boxEnd: number) => {
    if (!CLIPPED_OVERFLOWS.includes(overflow)) return [clipStart, clipEnd]
    const start = Math.max(clipStart, boxStart)
    const end = Math.min(clipEnd, boxEnd)
    if (end - start < VISIBLE_BOX_SIZE_MIN_PX) return [start, start]
    return [start, SCROLLABLE_OVERFLOWS.includes(overflow) ? Infinity : end]
}

export const createTextVisibilityReader = (view: Window) => {
    const range = view.document.createRange()
    const frameArea: ClipArea = { left: 0, top: 0, right: view.innerWidth, bottom: view.innerHeight }
    const initialVisibility: TextVisibility = {
        opacity: 1,
        clip: frameArea,
        positionedClip: frameArea,
        hasTextBackground: false,
        isReadable: true,
    }

    const readVisibility = (element: Element, inherited: TextVisibility): TextVisibility | null => {
        const style = view.getComputedStyle(element)
        const read = (property: string) => style.getPropertyValue(property)
        const hasEffect = (property: string) => !NO_EFFECT_VALUES.includes(read(property))
        const hasLength = (property: string) => Number.parseFloat(read(property)) > 0

        const hasBox = element.tagName === 'svg' || !BOXLESS_DISPLAYS.includes(read('display'))
        const contentVisibility = read('content-visibility')
        const filter = read('filter')
        const opacity = [...filter.matchAll(FILTER_OPACITY_PATTERN)].reduce(
            (product, [, amount]) => product * Number.parseFloat(amount),
            inherited.opacity * Number(read('opacity') || 1),
        )
        if (read('display') === 'none' || (hasBox && contentVisibility === 'hidden')) return null
        if (opacity < VISIBLE_OPACITY_MIN || filter.includes('url(') || MASKING_PROPERTIES.some(hasEffect)) return null
        if (hasEffect('animation-name') && !DOCUMENT_TIMELINE_PATTERN.test(read('animation-timeline'))) return null

        const readOverflow = (axis: 'x' | 'y') => {
            if (!hasBox || element === view.document.documentElement) return ''
            const isPaintContained = PAINT_CONTAINMENT_PATTERN.test(read('contain')) || contentVisibility === 'auto'
            const overflow = read(`overflow-${axis}`)
            return isPaintContained && !CLIPPED_OVERFLOWS.includes(overflow) ? 'clip' : overflow
        }
        const readBaseClip = () => {
            const position = read('position')
            if (position === 'fixed') return frameArea
            return position === 'absolute' ? inherited.positionedClip : inherited.clip
        }
        const baseClip = readBaseClip()
        const box = element.getBoundingClientRect()
        const [left, right] = clipAxis(readOverflow('x'), baseClip.left, baseClip.right, box.left, box.right)
        const [top, bottom] = clipAxis(readOverflow('y'), baseClip.top, baseClip.bottom, box.top, box.bottom)
        const clip = { left, top, right, bottom }
        const isContainingBlock = !['', 'static'].includes(read('position')) || CONTAINING_BLOCK_PROPERTIES.some(hasEffect)

        const hasTextBackground =
            inherited.hasTextBackground ||
            ((read('background-clip') || read('-webkit-background-clip')).includes('text') &&
                ['background-image', 'background-color'].some((property) => isPaintVisible(read(property), opacity)))
        const isInkVisible =
            element.namespaceURI === SVG_NAMESPACE
                ? isPaintVisible(read('fill'), opacity * Number(read('fill-opacity') || 1)) ||
                  (hasLength('stroke-width') && isPaintVisible(read('stroke'), opacity * Number(read('stroke-opacity') || 1)))
                : isPaintVisible(read('-webkit-text-fill-color') || read('color'), opacity) ||
                  (hasLength('-webkit-text-stroke-width') && isPaintVisible(read('-webkit-text-stroke-color'), opacity))

        return {
            opacity,
            clip,
            positionedClip: isContainingBlock ? clip : inherited.positionedClip,
            hasTextBackground,
            isReadable:
                !HIDDEN_VISIBILITIES.includes(read('visibility')) &&
                !hasEffect(TEXT_MASK_PROPERTY) &&
                !(Number.parseFloat(read('font-size')) < READABLE_FONT_SIZE_MIN_PX) &&
                (isInkVisible || hasTextBackground),
        }
    }

    const listTextBoxes = (text: Node) => {
        range.selectNodeContents(text)
        const parent = text.parentElement
        const formValue = parent?.matches(FORM_VALUE_SELECTOR) ? parent : null
        const select = parent?.matches(CHOSEN_OPTION_SELECTOR) ? parent.closest('select') : null
        return [range, formValue, select].flatMap((source) => [...(source?.getClientRects() ?? [])])
    }

    const isTextVisible = (text: Node, { clip, isReadable }: TextVisibility) =>
        isReadable &&
        listTextBoxes(text).some(
            (box) =>
                Math.min(box.right, clip.right) - Math.max(box.left, clip.left) >= VISIBLE_TEXT_WIDTH_MIN_PX &&
                Math.min(box.bottom, clip.bottom) - Math.max(box.top, clip.top) >= VISIBLE_BOX_SIZE_MIN_PX,
        )

    return { initialVisibility, readVisibility, isTextVisible }
}
