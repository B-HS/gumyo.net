import 'server-only'
import { adminBlogImageListApiSchema, type BlogImageUsage } from '@entities/blog-image/blog-image-admin.schema'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'

type AdminBlogImageListQuery = { page: number; q?: string; usage?: BlogImageUsage }

/** Lists the images of every uploader with the posts and the messages that use them. `q` searches the storage key. */
export const getAdminBlogImageList = async ({ page, q, usage }: AdminBlogImageListQuery) =>
    fetchAsViewer('/api/blog/admin/images', adminBlogImageListApiSchema, { page, q: q?.trim(), usage })
