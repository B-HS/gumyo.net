import { BlockListSchema } from '@entities/iidx-rank/block/block.dto'
import { HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const BLOCKS_ENDPOINT = '/api/blocks'

const blockListResponseSchema = createApiDataSchema(BlockListSchema)

const getBlockEndpoint = (handle: string) => `${BLOCKS_ENDPOINT}/${HandleSchema.parse(handle)}`

export const fetchBlockList = () => clientFetch(BLOCKS_ENDPOINT, blockListResponseSchema)

export const requestBlock = (handle: string) => clientFetch(getBlockEndpoint(handle), blockListResponseSchema, { method: 'PUT' })

export const requestUnblock = (handle: string) => clientFetch(getBlockEndpoint(handle), blockListResponseSchema, { method: 'DELETE' })
