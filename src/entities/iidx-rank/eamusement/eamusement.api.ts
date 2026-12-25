import {
    type ImportChannel,
    type ImportInput,
    ImportInputSchema,
    ImportResultSchema,
    ImportStatusResponseSchema,
} from '@entities/iidx-rank/eamusement/eamusement.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { IMPORT_CHANNEL_HEADER } from '@shared/iidx-rank/constants/eamusement'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

export const fetchImportStatus = () => clientFetch('/api/import/status', createApiDataSchema(ImportStatusResponseSchema))

export const postImportRecords = (viewerId: string, input: ImportInput, channelHint?: ImportChannel) =>
    clientFetch('/api/import/records', createApiDataSchema(ImportResultSchema), {
        method: 'POST',
        body: ImportInputSchema.parse(input),
        headers: { [VIEWER_ID_HEADER]: viewerId, ...(channelHint ? { [IMPORT_CHANNEL_HEADER]: channelHint } : {}) },
    })
