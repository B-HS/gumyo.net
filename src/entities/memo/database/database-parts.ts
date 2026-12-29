import type { MemoProperty, MemoSource, MemoView, ShownProperty } from '@entities/memo/database/database.schema'
import { comparePositions } from '@entities/memo/page/page-position'
import { isListed, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

export type MemoSourceMap = ReadonlyMap<string, MemoSource>
export type MemoViewMap = ReadonlyMap<string, MemoView>

const byPosition = (left: { position: string; id: string }, right: { position: string; id: string }) =>
    comparePositions(left.position, right.position) || comparePositions(left.id, right.id)

/** The sources of a database in their order. Those in the trash are left out. */
export const listSources = (sources: MemoSourceMap, databaseId: string) =>
    [...sources.values()].filter((source) => source.databaseId === databaseId && source.trashedAt === null).toSorted(byPosition)

export const listTrashedSources = (sources: MemoSourceMap, databaseId: string) =>
    [...sources.values()].filter((source) => source.databaseId === databaseId && source.trashedAt !== null).toSorted(byPosition)

/** Whether there is something to show. A view whose source is in the trash shows nothing, and a dashboard has no source of its own. */
const isShown = ({ type, sourceId }: MemoView, sources: MemoSourceMap) =>
    sourceId === null ? type === 'dashboard' : sources.get(sourceId)?.trashedAt === null

/** The tabs of a database. */
export const listViews = (views: MemoViewMap, sources: MemoSourceMap, databaseId: string) =>
    [...views.values()].filter((view) => view.pageId === databaseId && view.blockId === null && isShown(view, sources)).toSorted(byPosition)

/** The views that a block in the text of a page shows, or a dashboard. */
export const listEmbeddedViews = (views: MemoViewMap, sources: MemoSourceMap, pageId: string, blockId: string) =>
    [...views.values()]
        .filter(
            (view) => view.pageId === pageId && view.blockId === blockId && view.sourceId !== null && sources.get(view.sourceId)?.trashedAt === null,
        )
        .toSorted(byPosition)

/** The rows of a source in the order that the user has put them in. */
export const listRows = (pages: MemoPageMap, sourceId: string): readonly MemoPage[] =>
    [...pages.values()].filter((page) => page.sourceId === sourceId && isListed(page)).toSorted(byPosition)

/** What new rows can begin with. Views do not show them. */
export const listTemplates = (pages: MemoPageMap, sourceId: string): readonly MemoPage[] =>
    [...pages.values()].filter((page) => page.sourceId === sourceId && page.isTemplate && page.trashedAt === null).toSorted(byPosition)

export const listProperties = ({ properties }: MemoSource): readonly MemoProperty[] => properties.filter(({ deletedAt }) => deletedAt === null)

export const listDeletedProperties = ({ properties }: MemoSource): readonly MemoProperty[] => properties.filter(({ deletedAt }) => deletedAt !== null)

/** The name itself, or with the first number that makes it one that no property has yet. */
export const findFreeName = (source: MemoSource, name: string) => {
    const taken = new Set(listProperties(source).map((property) => property.name))
    if (!taken.has(name)) return name
    const count = Array.from({ length: taken.size + 1 }, (_, index) => index + 2).find((number) => !taken.has(`${name} ${number}`))
    return `${name} ${count ?? taken.size + 2}`
}

export type PropertyInView = { property: MemoProperty; shown: ShownProperty }

/** Every property in the order of the view. The title is always there, and at the front unless the view says otherwise. */
export const arrangeProperties = (source: MemoSource, view: MemoView): readonly PropertyInView[] => {
    const properties = listProperties(source)
    const said = view.config.properties ?? []
    const isSilent = said.length === 0
    const named = said.flatMap((shown) => {
        const property = properties.find(({ id }) => id === shown.propertyId)
        return property === undefined ? [] : [{ property, shown: property.type === 'title' ? { ...shown, isVisible: true } : shown }]
    })
    const rest = properties
        .filter(({ id }) => !named.some(({ property }) => property.id === id))
        .map((property) => ({ property, shown: { propertyId: property.id, isVisible: isSilent || property.type === 'title' } }))
    const title = rest.filter(({ property }) => property.type === 'title')
    return [...title, ...named, ...rest.filter(({ property }) => property.type !== 'title')]
}

export const listVisibleProperties = (source: MemoSource, view: MemoView) => arrangeProperties(source, view).filter(({ shown }) => shown.isVisible)
