import type { MetadataRoute } from 'next'

export const createManifestResponse = (manifest: MetadataRoute.Manifest) =>
    Response.json(manifest, { headers: { 'Content-Type': 'application/manifest+json' } })
