'use client'

import { FileUser, Plus } from 'lucide-react'
import type { FC } from 'react'
import type { z } from 'zod'
import { resumeListQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { type OwnResumeSummary, RESUME_TYPES } from '@entities/japanese-resume/own-resume.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { createResumeTitleColumn, RESUME_COLUMN } from '@features/gumyo/resume-table/resume-columns'
import { useConsoleList } from '@shared/gumyo/hooks/use-console-list'
import { createDetailHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { BarButton } from '@shared/ui/bar-button'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import type { ownResumeListSchema } from '@widgets/gumyo/resume-list/resume-list-query'

type OwnResumeListProps = { query: z.output<typeof ownResumeListSchema> }

const PATHNAME = '/manage/resume'
const NEW_RESUME_HREF = `${PATHNAME}/new`
const TYPE_OPTIONS = RESUME_TYPES.map((type) => ({ value: type, label: RESUME_TYPE_LABEL[type] }))

export const OwnResumeList: FC<OwnResumeListProps> = ({ query }) => {
    const address = { pathname: PATHNAME, query }
    const { footer, table } = useConsoleList(resumeListQueryOptions('own', query), address)

    const listSearch = createListSearch(query)
    const conditions = query.type ? [{ name: '종류', value: RESUME_TYPE_LABEL[query.type], params: ['type'] }] : []
    const columns: readonly ResourceTableColumn<OwnResumeSummary>[] = [
        createResumeTitleColumn(({ id }) => createDetailHref(`${PATHNAME}/${id}`, listSearch)),
        RESUME_COLUMN.type,
        RESUME_COLUMN.visibility,
        RESUME_COLUMN.shownOnSite,
        RESUME_COLUMN.updatedAt,
    ]

    return (
        <ConsolePage
            title='이력서'
            scrollKey={listSearch}
            end={<BarButton label='새 이력서' icon={<Plus />} tone='primary' href={NEW_RESUME_HREF} />}
            toolbar={
                <ListToolbar {...address} label='이력서' search={{ label: '제목', placeholder: '제목' }} conditions={conditions}>
                    <ListSelect {...address} label='종류' param='type' allLabel='전체 종류' options={TYPE_OPTIONS} />
                </ListToolbar>
            }
            bottom={<ListFooter {...footer} />}>
            <ResourceTable
                {...table}
                label='이력서 목록'
                columns={columns}
                getRowId={({ id }) => id.toString()}
                getRowName={({ title }) => title}
                empty={{ title: '이력서가 없습니다', icon: <FileUser /> }}
            />
        </ConsolePage>
    )
}
