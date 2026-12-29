import 'server-only'
import { createFormPath, formResponseSchema } from '@entities/memo/form/form.api'
import { fetchAsViewerOrNull } from '@shared/api/hub-server-fetch'

const VIEW_ID_PATTERN = /^[\w-]{1,64}$/

/** Reads a form for whoever wants to answer it, or `null` when there is none. */
export const getOpenForm = async (viewId: string) =>
    VIEW_ID_PATTERN.test(viewId) ? fetchAsViewerOrNull(createFormPath(viewId), formResponseSchema) : null
