const ORIENTATION_TAG = 0x0112
const SHORT_TYPE = 3
const LITTLE_ENDIAN_MARK = 0x4949
const BIG_ENDIAN_MARK = 0x4d4d
const TIFF_MAGIC = 42
const DIRECTORY_ENTRY_SIZE = 12
const LAST_ORIENTATION = 8
const EXIF_PREFIX = [0x45, 0x78, 0x69, 0x66, 0, 0] as const

/** The orientation of a picture that is stored upright. */
export const UPRIGHT_ORIENTATION = 1

const hasExifPrefix = (bytes: Uint8Array) => EXIF_PREFIX.every((byte, index) => bytes[index] === byte)

/** Reads how a viewer has to turn the picture from Exif data, with or without its `Exif` prefix. Data that cannot be read counts as upright. */
export const readExifOrientation = (exif: Uint8Array) => {
    const tiff = hasExifPrefix(exif) ? exif.subarray(EXIF_PREFIX.length) : exif
    const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)

    try {
        const mark = view.getUint16(0)
        const isLittleEndian = mark === LITTLE_ENDIAN_MARK
        if ((!isLittleEndian && mark !== BIG_ENDIAN_MARK) || view.getUint16(2, isLittleEndian) !== TIFF_MAGIC) return UPRIGHT_ORIENTATION

        const directory = view.getUint32(4, isLittleEndian)
        const entryCount = view.getUint16(directory, isLittleEndian)
        for (let index = 0; index < entryCount; index += 1) {
            const entry = directory + 2 + index * DIRECTORY_ENTRY_SIZE
            if (view.getUint16(entry, isLittleEndian) !== ORIENTATION_TAG) continue

            const orientation = view.getUint16(entry + 8, isLittleEndian)
            return orientation >= UPRIGHT_ORIENTATION && orientation <= LAST_ORIENTATION ? orientation : UPRIGHT_ORIENTATION
        }
    } catch (error) {
        if (!(error instanceof RangeError)) throw error
    }

    return UPRIGHT_ORIENTATION
}

/** Writes Exif data that holds nothing but the orientation. */
export const createOrientationExif = (orientation: number) =>
    Uint8Array.of(0x4d, 0x4d, 0, TIFF_MAGIC, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, SHORT_TYPE, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0)

export const withExifPrefix = (exif: Uint8Array) => Uint8Array.from([...EXIF_PREFIX, ...exif])
