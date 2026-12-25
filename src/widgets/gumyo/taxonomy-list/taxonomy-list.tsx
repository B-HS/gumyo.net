import 'server-only'
import type { ComponentProps, FC } from 'react'
import { getAdminCategoryList } from '@entities/category/category'
import { getAdminTagList } from '@entities/tag/tag'
import { createTaxonomyRows } from '@widgets/gumyo/taxonomy-list/taxonomy-row'
import { TaxonomyTable } from '@widgets/gumyo/taxonomy-list/taxonomy-table.client'

type TaxonomyListProps = Omit<ComponentProps<typeof TaxonomyTable>, 'rows'>

export const TaxonomyList: FC<TaxonomyListProps> = async (props) => {
    const [categories, tags] = await Promise.all([getAdminCategoryList(), getAdminTagList()])

    return <TaxonomyTable {...props} rows={createTaxonomyRows(categories, tags)} />
}
