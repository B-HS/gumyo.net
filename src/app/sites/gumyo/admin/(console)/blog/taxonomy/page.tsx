import type { Metadata } from 'next'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { TaxonomyList } from '@widgets/gumyo/taxonomy-list/taxonomy-list'
import { taxonomyListSchema } from '@widgets/gumyo/taxonomy-list/taxonomy-row'

export const metadata: Metadata = { title: '분류' }

export default withConsoleAccess({ section: 'admin', path: '/admin/blog/taxonomy', permission: 'taxonomy:read' }, ({ can, searchParams }) => (
    <TaxonomyList query={parseListQuery(taxonomyListSchema, searchParams)} canWrite={can('taxonomy:write')} canDelete={can('taxonomy:delete')} />
))
