import { createSha256 } from '@shared/lib/create-sha256'
import { md5 } from '@shared/lib/md5'

const HEX_RADIX = 16
const VERSION = '8'

const toUuid = (hex: string) => {
    const variant = ((Number.parseInt(hex.slice(16, 17), HEX_RADIX) & 0x3) | 0x8).toString(HEX_RADIX)
    return [hex.slice(0, 8), hex.slice(8, 12), `${VERSION}${hex.slice(13, 16)}`, `${variant}${hex.slice(17, 20)}`, hex.slice(20, 32)].join('-')
}

/** The same `seed` and `key` always give the same id, so that something that is sent again does not come twice. */
export const createImportId = (seed: string, key: string) => toUuid(md5(new TextEncoder().encode(`${seed}/${key}`)))

/** The id that the hub gives to a row that comes with a piece of a table. */
export const createRowId = async (pieceId: string, index: number) => toUuid(await createSha256(new TextEncoder().encode(`${pieceId}/${index}`)))
