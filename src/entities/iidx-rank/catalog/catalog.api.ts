import { CatalogSchema, CatalogSyncResultSchema } from '@entities/iidx-rank/catalog/catalog.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

export const fetchCatalog = () => clientFetch('/api/catalog', createApiDataSchema(CatalogSchema))

export const syncCatalog = () => clientFetch('/api/catalog/sync', createApiDataSchema(CatalogSyncResultSchema), { method: 'POST' })
