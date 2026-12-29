'use client'

import { Zap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoView } from '@entities/memo/database/database.schema'
import { findDateSource } from '@entities/memo/database/row-bars'
import { findSubgrouping } from '@entities/memo/database/view-rows'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { FilterMenu } from '@widgets/memo/database-pane/filter-menu.client'
import { FormMenu } from '@widgets/memo/database-pane/form-menu.client'
import { PropertiesMenu } from '@widgets/memo/database-pane/properties-menu.client'
import { SortMenu } from '@widgets/memo/database-pane/sort-menu.client'
import type { ShownView } from '@widgets/memo/database-pane/use-shown-view'
import { ViewChoiceBar } from '@widgets/memo/database-pane/view-choice-bar'
import { ViewSettingsMenu } from '@widgets/memo/database-pane/view-settings-menu.client'
import { ViewTabs } from '@widgets/memo/database-pane/view-tabs.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewToolbarProps = {
    state: ShownView
    views: readonly MemoView[]
    /** Shows another view where it stands. Without it every view has an address. */
    onViewSelect?: (viewId: string) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** The views of a database side by side, and what can be chosen for the one that is shown. */
export const ViewToolbar: FC<ViewToolbarProps> = ({ state, views, onViewSelect, onDialogOpen }) => {
    const t = useTranslations('memo.automation')
    const { pages } = useMemoState()
    const { view, source, context, grouping, isLocked, filterOpened, setFilterOpened } = state
    if (view === undefined || source === undefined) return null

    const database = pages.get(source.databaseId)
    const isForm = view.type === 'form'

    return (
        <>
            <div className='flex h-9 shrink-0 items-stretch border-y border-border bg-muted/35'>
                <ViewTabs views={views} selected={view} isLocked={isLocked} onSelect={onViewSelect} onDialogOpen={onDialogOpen} />
                {isForm ? (
                    <FormMenu source={source} view={view} isLocked={isLocked} />
                ) : (
                    <>
                        <FilterMenu view={view} context={context} opened={filterOpened} onOpenedChange={setFilterOpened} />
                        <SortMenu view={view} properties={context.properties} />
                    </>
                )}
                {isLocked ? null : (
                    <>
                        <ViewSettingsMenu
                            source={source}
                            view={view}
                            properties={context.properties}
                            grouping={grouping}
                            subgrouping={findSubgrouping(source, view)}
                            dates={findDateSource(source, view)}
                            onDialogOpen={onDialogOpen}
                        />
                        {isForm ? null : <PropertiesMenu source={source} view={view} onDialogOpen={onDialogOpen} />}
                        {database === undefined ? null : (
                            <BarIconButton label={t('title')} onClick={() => onDialogOpen({ type: 'automations', page: database })}>
                                <Zap aria-hidden='true' />
                            </BarIconButton>
                        )}
                    </>
                )}
            </div>
            {isForm ? null : <ViewChoiceBar view={view} properties={context.properties} isLocked={isLocked} />}
        </>
    )
}
