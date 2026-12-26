import 'server-only'
import { CatalogSchema, CatalogStateSchema } from '@entities/iidx-rank/catalog/catalog.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxKept, fetchIidxPublic } from '@shared/iidx-rank/api/iidx-server-request'

const CATALOG_PATH = '/catalog'
const CATALOG_REVALIDATE_SECONDS = 300

/** Reads the charts, which are kept until the hub fetches the source again. The hub ignores `generation`. It only makes the key of the kept list. */
export const getCatalog = async () => {
    const { generation } = await fetchIidxPublic(`${CATALOG_PATH}/state`, createApiDataSchema(CatalogStateSchema))
    return fetchIidxKept(CATALOG_PATH, createApiDataSchema(CatalogSchema), { revalidate: CATALOG_REVALIDATE_SECONDS, query: { generation } })
}
