'use client'

import { CornerDownRight, CornerLeftUp, PanelRight, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { listRows, listTemplates } from '@entities/memo/database/database-parts'
import type { MemoRowFilter, MemoView } from '@entities/memo/database/database.schema'
import { findParentProperty, readParentId } from '@entities/memo/database/row-tree'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import { createFittingValues, findGrouping, listViewRows } from '@entities/memo/database/view-rows'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useFoldedRows } from '@features/memo/database-view/use-folded-rows'
import { useRowContext } from '@features/memo/database-view/use-row-context'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useSeenSource } from '@features/memo/database/use-seen-source'
import { useTemplateCommands } from '@features/memo/database/use-template-commands'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

type ShownViewOptions = {
    view: MemoView | undefined
    /** Nobody changes how the database is made. */
    isLocked: boolean
    /** Nobody changes anything. */
    isReadOnly: boolean
    /** The row that is open beside the view. */
    rowId: string | null
    getRowHref: (rowId: string) => string
    /** What the dashboard around the view says. */
    also?: MemoRowFilter | null
    /** What new rows have because of that. */
    starts?: MemoValueChanges
    /** Called when the row that is open beside the view is gone. */
    onRowLeave: () => void
}

const NO_PAGES: readonly MemoPage[] = []
const NO_ROWS: ReadonlySet<string> = new Set()

/** The rows of a view with everything that can be done with them, for a database that has the screen and for one in a text. */
export const useShownView = ({ view, isLocked, isReadOnly, rowId, getRowHref, also, starts, onRowLeave }: ShownViewOptions) => {
    const [chosenIds, setChosenIds] = useState(NO_ROWS)
    /** New rows stay until the user goes to another view, also when they do not fit its conditions yet. */
    const [added, setAdded] = useState<{ viewId: string | null; rowIds: ReadonlySet<string> }>({ viewId: null, rowIds: NO_ROWS })
    const [isCopying, setIsCopying] = useState(false)
    const [filterOpened, setFilterOpened] = useState<string | null | undefined>(undefined)

    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { createRow, changeCell, removeRows } = useRowCommands()
    const { unfold } = useFoldedRows()
    const { createRowOf } = useTemplateCommands()

    const stored = view?.sourceId ? sources.get(view.sourceId) : undefined
    const { source, rows } = useSeenSource(stored, stored === undefined ? NO_PAGES : listRows(pages, stored.id))
    const context = useRowContext(source)
    const keptIds = added.viewId === view?.id ? added.rowIds : NO_ROWS
    const shown = source === undefined || view === undefined ? { rows, groups: null } : listViewRows(rows, source, view, context, keptIds, also)
    const grouping = source === undefined || view === undefined ? null : findGrouping(source, view)
    const chosenRows = shown.rows.filter(({ id }) => chosenIds.has(id))
    const templates = stored === undefined ? NO_PAGES : listTemplates(pages, stored.id)
    const defaultTemplate = templates.find(({ id }) => id === stored?.settings.defaultTemplateId)

    const openRow = (id: string) => openHref(getRowHref(id))

    const keepRow = (keptIn: string, id: string) =>
        setAdded((former) => ({ viewId: keptIn, rowIds: new Set([...(former.viewId === keptIn ? former.rowIds : NO_ROWS), id]) }))

    const addRow = (values: MemoValueChanges = {}, title = '') => {
        if (source === undefined || view === undefined) return ''
        const id = createRow(source, { ...createFittingValues(source, view), ...starts, ...values }, title)
        keepRow(view.id, id)
        return id
    }

    /** Without a template the row is empty. What `values` say counts more than the template. */
    const addRowOf = async (template: MemoPage | null, values: MemoValueChanges = {}) => {
        if (template === null || stored === undefined || view === undefined) return openRow(addRow(values))
        setIsCopying(true)
        const id = await createRowOf(stored, template, { ...createFittingValues(stored, view), ...starts, ...values }, () => openRow(addRow(values)))
        setIsCopying(false)
        if (id === null) return
        keepRow(view.id, id)
        openRow(id)
    }

    /** Opens a new row that begins with what the user has chosen for the source. */
    const startRow = (values?: MemoValueChanges) => void addRowOf(defaultTemplate ?? null, values)

    const removeAll = (gone: readonly MemoPage[]) => {
        removeRows(gone)
        setChosenIds(NO_ROWS)
        if (gone.some(({ id }) => id === rowId)) onRowLeave()
    }

    const listPartActions = (row: MemoPage): readonly MemoAction[] => {
        const parentProperty = source === undefined ? null : findParentProperty(source)
        if (parentProperty === null) return []
        const hasParent = readParentId(row, parentProperty) !== null
        return [
            {
                key: 'add-part',
                label: t('database.partAdd'),
                icon: <CornerDownRight />,
                onSelect: () => {
                    unfold(row.id)
                    startRow({ [parentProperty.id]: { relation: [row.id] } })
                },
            },
            ...(hasParent
                ? [
                      {
                          key: 'leave-parent',
                          label: t('database.partLeave'),
                          icon: <CornerLeftUp />,
                          onSelect: () => changeCell(row, parentProperty, null),
                      },
                  ]
                : []),
        ]
    }

    const listRowActions = (row: MemoPage): readonly MemoAction[] => [
        { key: 'open', label: t('database.openRow'), icon: <PanelRight />, onSelect: () => openRow(row.id) },
        ...(isReadOnly
            ? []
            : [
                  ...listPartActions(row),
                  {
                      key: 'remove',
                      label: t('remove'),
                      icon: <Trash2 />,
                      isDestructive: true,
                      onSelect: () => removeAll(chosenIds.has(row.id) ? chosenRows : [row]),
                  },
              ]),
    ]

    return {
        view,
        /** As the hub has it, with rollups and formulas as they are. */
        stored,
        source,
        rows,
        shown,
        context,
        grouping,
        templates,
        defaultTemplate,
        chosenRows,
        rowId,
        isLocked,
        isReadOnly,
        isCopying,
        filterOpened,
        getRowHref,
        openRow,
        addRow,
        addRowOf,
        startRow,
        removeAll,
        listRowActions,
        setChosenIds,
        chooseNone: () => setChosenIds(NO_ROWS),
        setFilterOpened,
    }
}

export type ShownView = ReturnType<typeof useShownView>
