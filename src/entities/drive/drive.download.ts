import { z } from 'zod'
import { DRIVE_API_PATH } from '@entities/drive/drive.constant'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { downloadInFrame } from '@shared/lib/download-in-frame'

const HTTP_PROTOCOL = /^https?$/

const downloadUrlApiSchema = createApiDataSchema(
    z.object({ url: z.url({ protocol: HTTP_PROTOCOL }), name: z.string(), expiresAt: z.iso.datetime().nullable() }),
)

/** Saves one file without leaving the page. The site needs `getDriveDownloadSources()` in the `frame` sources of its policy. */
export const downloadAsset = async (assetId: number) => {
    const { url } = await fetchHub(`${DRIVE_API_PATH.ASSET(assetId)}/download-url`, downloadUrlApiSchema)
    downloadInFrame(url)
}
