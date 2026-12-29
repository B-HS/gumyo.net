import type { MemoOption, MemoProperty, MemoSource, MemoView, PropertyType } from '@entities/memo/database/database.schema'

export const createMemoOption = (option: Partial<MemoOption> & Pick<MemoOption, 'id' | 'name'>): MemoOption => ({
    color: null,
    group: null,
    position: 'a0',
    ...option,
})

export const createMemoProperty = (type: PropertyType, property: Partial<MemoProperty> & Pick<MemoProperty, 'id'>): MemoProperty => ({
    name: property.id,
    type,
    config: {},
    description: null,
    position: 'a0',
    mirrorOf: null,
    deletedAt: null,
    options: [],
    ...property,
})

export const createMemoSource = (source: Partial<MemoSource> & Pick<MemoSource, 'id' | 'databaseId'>): MemoSource => ({
    title: '',
    position: 'a0',
    settings: { layout: {} },
    trashedAt: null,
    properties: [createMemoProperty('title', { id: `${source.id}-title`, name: '이름' })],
    ...source,
})

export const createMemoView = (view: Partial<MemoView> & Pick<MemoView, 'id' | 'pageId' | 'sourceId'>): MemoView => ({
    blockId: null,
    name: '',
    type: 'table',
    config: {},
    position: 'a0',
    preference: null,
    ...view,
})
