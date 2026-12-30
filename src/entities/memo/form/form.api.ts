import { openFormSchema, thanksSchema } from '@entities/memo/form/form.schema'
import type { FormAnswers } from '@entities/memo/form/form'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

export const formResponseSchema = createApiDataSchema(openFormSchema)
const thanksResponseSchema = createApiDataSchema(thanksSchema)

export const createFormPath = (viewId: string) => `/api/memo/forms/${encodeURIComponent(viewId)}`

export const formApi = {
    /** The same `id` makes only one row, so that a form can be sent once more when nobody knows whether it has arrived. */
    answer: (viewId: string, answers: FormAnswers & { id: string }) =>
        clientFetch(createHubUrl(`${createFormPath(viewId)}/answers`), thanksResponseSchema, { method: 'POST', body: answers }),
}
