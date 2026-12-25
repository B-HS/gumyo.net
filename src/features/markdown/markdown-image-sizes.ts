type SizeEntry = { minWidth: number; size: string }

export const BODY_IMAGE_DEFAULT_HEIGHT = 300

const BODY_IMAGE_LAYOUT = [
    { minWidth: 1024, gutter: 344 },
    { minWidth: 640, gutter: 48 },
    { minWidth: 0, gutter: 32 },
] as const

const toCondition = ({ minWidth, size }: SizeEntry) => (minWidth > 0 ? `(min-width: ${minWidth}px) ${size}` : size)

/**
 * Builds the `sizes` attribute of a body image.
 * Each layout range shows the image at its own width until the content column gets narrower than the image.
 * @param displayWidth - CSS pixel width the image is drawn at when the column is wide enough. Without it the image fills the column.
 */
export const createBodyImageSizes = (displayWidth = Number.POSITIVE_INFINITY) => {
    const fixedSize = `${displayWidth}px`
    const entries = BODY_IMAGE_LAYOUT.flatMap<SizeEntry>(({ minWidth, gutter }, index) => {
        const upperBound = index === 0 ? Number.POSITIVE_INFINITY : BODY_IMAGE_LAYOUT[index - 1].minWidth
        const boundary = displayWidth + gutter
        const fluidEntry = { minWidth, size: `calc(100vw - ${gutter}px)` }

        if (boundary >= upperBound) return [fluidEntry]
        if (boundary <= minWidth) return [{ minWidth, size: fixedSize }]

        return [{ minWidth: boundary, size: fixedSize }, fluidEntry]
    })

    return entries
        .filter((entry, index) => entries[index + 1]?.size !== entry.size)
        .map(toCondition)
        .join(', ')
}
