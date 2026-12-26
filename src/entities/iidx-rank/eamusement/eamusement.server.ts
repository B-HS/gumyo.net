import 'server-only'
import { ImportStatusResponseSchema } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxAsViewer } from '@shared/iidx-rank/api/iidx-server-request'

export const getImportStatus = () => fetchIidxAsViewer('/import/status', createApiDataSchema(ImportStatusResponseSchema))
