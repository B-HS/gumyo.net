import type { MemoOption, MemoProperty, MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { applyViewOperations } from '@entities/memo/sync/apply-operations'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

type FakeMemoStructureOptions = {
    sources: readonly MemoSource[]
    views: readonly MemoView[]
    listValues: (propertyId: string) => readonly MemoValue[]
}

const NO_CONTENT = 204
const DELETED_AT = '2026-12-29T10:00:00.000Z'
const KINDS: readonly string[] = ['databases', 'sources', 'properties', 'options', 'views']

/** Plays how the hub keeps the sources and views of databases. */
export const createFakeMemoStructure = ({ sources: firstSources, views: firstViews, listValues }: FakeMemoStructureOptions) => {
    const sources = new Map(firstSources.map((source) => [source.id, source]))
    const state: { views: ReadonlyMap<string, MemoView> } = { views: new Map(firstViews.map((view) => [view.id, view])) }
    const deleted: { entity: string; id: string }[] = []

    const saveSource = (source: MemoSource) => {
        sources.set(source.id, source)
        return createDataResponse(source)
    }

    const saveView = (view: MemoView) => {
        state.views = new Map([...state.views, [view.id, view]])
        return createDataResponse(view)
    }

    const changeProperties = (source: MemoSource, change: (property: MemoProperty) => MemoProperty) =>
        saveSource({ ...source, properties: source.properties.map(change) })

    /** Lets the source that a relation leads to show it from there. */
    const addMirror = (sourceId: string, relation: MemoProperty, name: string) => {
        const target = sources.get(relation.config.relation?.sourceId ?? '')
        if (target === undefined) return
        const mirror = createMemoProperty('relation', {
            id: `${relation.id}-mirror`,
            name,
            mirrorOf: relation.id,
            config: { relation: { sourceId } },
        })
        saveSource({ ...target, properties: [...target.properties, mirror] })
    }

    const removeMirror = (relationId: string) =>
        [...sources.values()].forEach((source) =>
            saveSource({ ...source, properties: source.properties.filter(({ mirrorOf }) => mirrorOf !== relationId) }),
        )

    const answerSource = (id: string, part: string | undefined, method: string, body: object) => {
        const source = sources.get(id)
        if (source === undefined) return createErrorResponse(404, 'MEMO_SOURCE_NOT_FOUND', id)
        if (part === 'restore') return saveSource({ ...source, trashedAt: null })
        if (method === 'DELETE') return saveSource({ ...source, trashedAt: DELETED_AT })
        if (part === 'move') {
            const moved = { ...source, ...body }
            saveView(createMemoView({ id: `${id}-moved`, pageId: moved.databaseId, sourceId: id, position: `a${state.views.size}` }))
            return saveSource(moved)
        }
        if (part !== 'properties') return saveSource({ ...source, ...body })
        const sent: Partial<MemoProperty> = body
        if (source.properties.some(({ name }) => name === sent.name)) return createErrorResponse(409, 'MEMO_NAME_TAKEN', `${sent.name}`)
        const { mirror, ...said }: Partial<MemoProperty> & { mirror?: { name: string } } = sent
        const property = createMemoProperty(sent.type ?? 'text', { ...said, id: sent.id ?? 'new-property' })
        if (mirror !== undefined) addMirror(source.id, property, mirror.name)
        return saveSource({ ...source, properties: [...source.properties, property] })
    }

    const answerProperty = (id: string, part: string | undefined, method: string, body: object) => {
        const source = [...sources.values()].find(({ properties }) => properties.some((property) => property.id === id))
        if (source === undefined) return createErrorResponse(404, 'MEMO_PROPERTY_NOT_FOUND', id)
        const isIt = (property: MemoProperty) => property.id === id
        const changeIt = (changes: Partial<MemoProperty>) =>
            changeProperties(source, (property) => (isIt(property) ? { ...property, ...changes } : property))
        if (part === 'type' && method === 'POST') return createDataResponse({ valueCount: listValues(id).length, lostCount: 1 })
        if (part === 'restore') return changeIt({ deletedAt: null })
        if (part === 'duplicate') {
            const copies = source.properties.filter(isIt).map((property) => ({ ...property, id: `${id}-copy`, name: `${property.name} (2)` }))
            return saveSource({ ...source, properties: [...source.properties, ...copies] })
        }
        if (part === 'options') {
            const option = createMemoOption({ id: 'new-option', name: '', ...body })
            return changeProperties(source, (property) => (isIt(property) ? { ...property, options: [...property.options, option] } : property))
        }
        if (method === 'DELETE') return changeIt({ deletedAt: DELETED_AT })
        const { mirror, ...changes }: Partial<MemoProperty> & { mirror?: { name: string } | null } = body
        const relation = source.properties.find(isIt)
        if (mirror === null) removeMirror(id)
        if (mirror !== undefined && mirror !== null && relation !== undefined) addMirror(source.id, relation, mirror.name)
        return changeIt(changes)
    }

    const answerOption = (id: string, method: string, body: object) => {
        const source = [...sources.values()].find(({ properties }) => properties.some(({ options }) => options.some((option) => option.id === id)))
        if (source === undefined) return createErrorResponse(404, 'MEMO_OPTION_NOT_FOUND', id)
        const change = (options: readonly MemoOption[]) =>
            method === 'DELETE'
                ? options.filter((option) => option.id !== id)
                : options.map((option) => (option.id === id ? { ...option, ...body } : option))
        return changeProperties(source, (property) => ({ ...property, options: change(property.options) }))
    }

    const answerView = (id: string | undefined, part: string | undefined, method: string, body: object) => {
        const sent: Partial<MemoView> = body
        if (id === undefined)
            return saveView(createMemoView({ id: 'new-view', pageId: '', sourceId: null, ...sent, position: `a${state.views.size}` }))
        const view = state.views.get(id)
        if (view === undefined) return createErrorResponse(404, 'MEMO_VIEW_NOT_FOUND', id)
        if (part === 'duplicate') return saveView({ ...view, id: `${id}-copy`, name: `${view.name} (2)`, position: `${view.position}V` })
        if (state.views.size === 1) return createErrorResponse(409, 'MEMO_LAST_VIEW', id)
        state.views = new Map([...state.views].filter(([other]) => other !== id))
        deleted.push({ entity: 'view', id })
        return new Response(null, { status: NO_CONTENT })
    }

    return {
        sources,
        getView: (id: string) => state.views.get(id),
        listChanges: () => ({ sources: [...sources.values()], views: [...state.views.values()] }),
        listDeleted: () => deleted,
        /** A new database comes with a table of nothing but titles. */
        addDatabase: (databaseId: string) => {
            sources.set(`${databaseId}-source`, createMemoSource({ id: `${databaseId}-source`, databaseId }))
            saveView(createMemoView({ id: `${databaseId}-view`, pageId: databaseId, sourceId: `${databaseId}-source` }))
        },
        addView: (view: MemoView) => void saveView(view),
        carryOut: (id: string, operation: MemoOperation) => {
            state.views = applyViewOperations(state.views, [{ id, order: 0, changedAt: DELETED_AT, operation }])
        },
        /** `null` for an address that is about something else. */
        answer: (pathname: string, method: string, body: unknown): Response | null => {
            const [kind = '', id, part] = pathname.replace('/api/memo/', '').split('/')
            if (!KINDS.includes(kind)) return null
            const sent = typeof body === 'object' && body !== null ? body : {}
            if (kind === 'views') return answerView(id, part, method, sent)
            if (id === undefined) return null
            if (kind === 'sources') return answerSource(id, part, method, sent)
            if (kind === 'properties') return answerProperty(id, part, method, sent)
            if (kind === 'options') return answerOption(id, method, sent)
            if (method === 'GET') return createDataResponse({ sources: [...sources.values()].filter(({ databaseId }) => databaseId === id) })
            return saveSource(createMemoSource({ id: `${id}-source-${sources.size + 1}`, databaseId: id, position: `a${sources.size}`, ...sent }))
        },
    }
}
