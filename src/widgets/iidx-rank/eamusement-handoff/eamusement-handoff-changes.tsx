'use client'

import type { FC } from 'react'
import { useCatalog } from '@entities/iidx-rank/catalog/catalog.query'
import { toImportChangeRows } from '@entities/iidx-rank/eamusement/eamusement-change-rows'
import type { ImportResult } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { EamusementChangeTable } from '@features/iidx-rank/eamusement-change-table/eamusement-change-table'

type EamusementHandoffChangesProps = Pick<ImportResult, 'changes'>

export const EamusementHandoffChanges: FC<EamusementHandoffChangesProps> = ({ changes }) => {
    const { data: catalog } = useCatalog()

    return <EamusementChangeTable rows={toImportChangeRows(changes, catalog.charts)} />
}
