import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource, SourcePageLayout } from '@entities/memo/database/database.schema'

const NO_LAYOUT: SourcePageLayout = { pinned: [], place: 'top' }

export const getPageLayout = ({ settings }: Pick<MemoSource, 'settings'>): SourcePageLayout => settings.page ?? NO_LAYOUT

/** What can stand below the title. The title does already. */
export const listPageProperties = (source: MemoSource): readonly MemoProperty[] => listProperties(source).filter(({ type }) => type !== 'title')

/** What stands below the title, in the order that the user has chosen. */
export const listPinnedProperties = (source: MemoSource): readonly MemoProperty[] => {
    const properties = listPageProperties(source)
    return getPageLayout(source).pinned.flatMap((pinnedId) => properties.find(({ id }) => id === pinnedId) ?? [])
}
