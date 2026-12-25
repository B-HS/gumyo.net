import { CheckerSchema, type RecordInput, RecordInputSchema, RecordSchema } from '@entities/iidx-rank/checker/checker.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

export const fetchChecker = () => clientFetch('/api/records', createApiDataSchema(CheckerSchema))

export const saveRecord = (userId: string, input: RecordInput) =>
    clientFetch('/api/records', createApiDataSchema(RecordSchema), {
        method: 'PATCH',
        body: RecordInputSchema.parse(input),
        headers: { [VIEWER_ID_HEADER]: userId },
    })

export const refreshChecker = () => clientFetch('/api/cache/refresh', createApiDataSchema(CheckerSchema), { method: 'POST' })
