import { z } from 'zod'
import { pageParam } from '@shared/gumyo/lib/list-query'

export const ownMailUploadListSchema = z.object({ page: pageParam })
