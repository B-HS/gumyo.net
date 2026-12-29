import { z } from 'zod'
import { type Automation, automationSchema } from '@entities/memo/automation/automation.schema'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const NO_CONTENT = 204
const NOT_FOUND = 404
const BAD_REQUEST = 400
const GONE = 'MEMO_AUTOMATION_NOT_FOUND'

const newSchema = z.strictObject({
    id: z.string(),
    pageId: z.string().optional(),
    sourceId: z.string().optional(),
    viewId: z.string().optional(),
    name: z.string().min(1).max(100),
    trigger: automationSchema.shape.trigger,
    actions: automationSchema.shape.actions,
})
const changeSchema = z
    .strictObject(newSchema.pick({ name: true, trigger: true, actions: true }).shape)
    .partial()
    .extend({ isActive: z.boolean().optional() })
const pressSchema = z.strictObject({ pageId: z.string().optional() })

/** Makes a button or an automation as the hub writes it. */
export const createMemoAutomation = (automation: Partial<Automation> & Pick<Automation, 'id' | 'pageId'>): Automation => ({
    sourceId: null,
    viewId: null,
    name: automation.id,
    trigger: { type: 'button' },
    actions: [],
    isActive: true,
    failure: null,
    nextAt: null,
    lastRunAt: null,
    ...automation,
})

/** Keeps the buttons and automations of the fake hub. `presses` are the runs that were asked for. */
export const createFakeMemoAutomations = (first: readonly Automation[], findDatabaseId: (sourceId: string) => string | undefined) => {
    const kept = new Map(first.map((automation) => [automation.id, automation]))
    const presses: { id: string; rowId: string | null }[] = []

    const add = (body: unknown) => {
        const { pageId, sourceId, viewId = null, ...draft } = newSchema.parse(body)
        const home = pageId ?? findDatabaseId(sourceId ?? '')
        const isPlaced = (draft.trigger.type === 'button' && pageId !== undefined) !== (sourceId !== undefined)
        if (home === undefined || !isPlaced) return createErrorResponse(BAD_REQUEST, 'VALIDATION_ERROR', '맞지 않는 요청입니다')
        const added = createMemoAutomation({ ...draft, pageId: home, sourceId: sourceId ?? null, viewId })
        kept.set(added.id, added)
        return createDataResponse(added)
    }

    const answer = (path: string, method: string, body: unknown) => {
        if (path === '') return add(body)
        const [id = '', part] = path.slice(1).split('/')
        const known = kept.get(id)
        if (known === undefined) return createErrorResponse(NOT_FOUND, GONE, '없는 버튼입니다')
        if (part === 'run') {
            const { pageId = null } = pressSchema.parse(body)
            if ((pageId === null) !== (known.sourceId === null)) return createErrorResponse(BAD_REQUEST, 'MEMO_NO_ROW', '행이 아닙니다')
            presses.push({ id, rowId: pageId })
            return createDataResponse({ pageIds: [] })
        }
        if (method === 'DELETE') {
            kept.delete(id)
            return new Response(null, { status: NO_CONTENT })
        }
        const changes = changeSchema.parse(body)
        const changed = { ...known, ...changes, failure: changes.isActive === true ? null : known.failure }
        kept.set(id, changed)
        return createDataResponse(changed)
    }

    return {
        presses,
        list: () => [...kept.values()],
        answer,
        answerPage: (pageId: string) => createDataResponse([...kept.values()].filter((automation) => automation.pageId === pageId)),
    }
}
