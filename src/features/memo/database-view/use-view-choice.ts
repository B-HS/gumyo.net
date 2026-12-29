'use client'

import type { MemoRowFilter, MemoRowSort, MemoView, MemoViewPreference } from '@entities/memo/database/database.schema'
import { createPreference, getFilter, getSorts } from '@entities/memo/database/view-rows'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/**
 * Changes which rows a view shows and in which order. At first only the user sees that, so that a look at something does not change the view
 * for everybody, and `shareChoice` makes it a part of the view.
 */
export const useViewChoice = () => {
    const store = useMemoStore()

    const choose = (view: MemoView, choice: MemoViewPreference) =>
        store.change({ type: 'preference.set', viewId: view.id, preference: createPreference(view, choice) })

    return {
        changeFilter: (view: MemoView, filter: MemoRowFilter) => choose(view, { filter }),
        changeSorts: (view: MemoView, sorts: readonly MemoRowSort[]) => choose(view, { sorts }),
        clearChoice: (view: MemoView) => choose(view, { filter: { match: 'all', conditions: [] }, sorts: [] }),
        /** Goes back to what the view says. */
        dropChoice: (view: MemoView) => store.change({ type: 'preference.set', viewId: view.id, preference: null }),
        shareChoice: (view: MemoView) =>
            store.change(
                { type: 'view.update', viewId: view.id, changes: { config: { ...view.config, filter: getFilter(view), sorts: getSorts(view) } } },
                { type: 'preference.set', viewId: view.id, preference: null },
            ),
    }
}
