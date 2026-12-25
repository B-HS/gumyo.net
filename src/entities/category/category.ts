import 'server-only'
import { adminCategoryListApiSchema, categoryListApiSchema } from '@entities/category/category.schema'
import { fetchAsViewer, fetchPublic } from '@shared/api/hub-server-fetch'

export const CATEGORY_CACHE_TAG = 'categories'

export const getCategoryList = async () => fetchPublic('/api/blog/categories', categoryListApiSchema, { tags: [CATEGORY_CACHE_TAG] })

export const getAdminCategoryList = async () => fetchAsViewer('/api/blog/admin/categories', adminCategoryListApiSchema)
