import 'server-only'
import { CheckerSchema } from '@entities/iidx-rank/checker/checker.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxAsViewer } from '@shared/iidx-rank/api/iidx-server-request'

export const getChecker = () => fetchIidxAsViewer('/records', createApiDataSchema(CheckerSchema))
