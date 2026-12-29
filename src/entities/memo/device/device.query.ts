import { queryOptions } from '@tanstack/react-query'
import { deviceApi } from '@entities/memo/device/device.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const devicesQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.DEVICES, queryFn: ({ signal }) => deviceApi.list(signal), retry: false })
