export type PictureShape = { side: number; type: string }

/** What the hub takes. A list has the icon of every page in it, so they have to be small. */
const MAX_BYTES = 8192
const SIDES_PX = [128, 96, 64, 48, 32] as const
const JPEG = 'image/jpeg'
const WEBP = 'image/webp'
const KNOWN_TYPES: readonly string[] = [WEBP, JPEG, 'image/png']

/** The largest way to write a picture that the hub still takes. A browser that cannot write WebP answers with PNG, which is larger. */
export const findSmallPicture = async (write: (shape: PictureShape) => Promise<Blob>, isOpaque: boolean): Promise<Blob | null> => {
    const types = isOpaque ? [WEBP, JPEG] : [WEBP]
    for (const side of SIDES_PX)
        for (const type of types) {
            const written = await write({ side, type })
            if (KNOWN_TYPES.includes(written.type) && written.size <= MAX_BYTES) return written
        }
    return null
}
