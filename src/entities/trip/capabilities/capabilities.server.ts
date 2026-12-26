import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { readPublicTripApi } from '@shared/trip/server/hub'

const capabilitiesSchema = z.object({ uploads: z.boolean(), ai: z.boolean(), storageBaseUrl: z.url().nullable() })

/** Tells what the hub is set up for, once per render: whether pictures can be uploaded, where they are, and whether AI keys can be stored. */
export const getTripCapabilities = cache(async () => readPublicTripApi('/capabilities', capabilitiesSchema))
