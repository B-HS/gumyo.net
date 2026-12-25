import 'server-only'
import { PUBLIC_WEB_RESUME_PATH, webResumeApiSchema } from '@entities/web-resume/web-resume.api'
import { fetchPublic } from '@shared/api/hub-server-fetch'

export const WEB_RESUME_CACHE_TAG = 'web-resume'

const WEB_RESUME_REVALIDATE_SECONDS = 60

export const getWebResume = () =>
    fetchPublic(PUBLIC_WEB_RESUME_PATH, webResumeApiSchema, { tags: [WEB_RESUME_CACHE_TAG], revalidate: WEB_RESUME_REVALIDATE_SECONDS })
