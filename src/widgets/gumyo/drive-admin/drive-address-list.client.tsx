'use client'

import { useQuery } from '@tanstack/react-query'
import { Download, Link2 } from 'lucide-react'
import type { FC } from 'react'
import { useMoveFiles, writtenAddressListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import type { WrittenAddress } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { downloadBlob } from '@shared/lib/download-blob'
import { BarButton } from '@shared/ui/bar-button'
import { formatCount } from '@shared/ui/format-count'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

type DriveAddressListProps = {
    /** Whether the viewer has `drive:write`. */
    canMove: boolean
}

const ADDRESS = { pathname: '/admin/drive/addresses', query: {} }
const FILE_NAME = 'file-addresses.json'
const JSON_INDENT = 2

const PLACE_LABEL: Readonly<Record<string, string>> = {
    post: '글',
    postDraft: '고치던 글',
    message: '로그',
    comment: '댓글',
    profile: '프로필 사진',
}
const STATE_LABEL = { moved: '새 주소 있음', renamed: '도메인만 바뀜', unknown: '모르는 파일' } as const satisfies Record<
    WrittenAddress['state'],
    string
>

const renderAddress = (address: string) => (
    <span title={address} className='block max-w-48 truncate font-mono text-2xs leading-normal md:max-w-72'>
        {address}
    </span>
)

const COLUMNS: readonly ResourceTableColumn<WrittenAddress>[] = [
    {
        key: 'place',
        label: '쓰인 곳',
        isPriority: true,
        render: ({ place, id, title }) => (
            <span title={title ?? undefined} className='block max-w-32 truncate leading-normal font-medium md:max-w-56'>
                {PLACE_LABEL[place] ?? place} {id}
                {title ? <span className='ms-1.5 font-normal text-muted-foreground'>{title}</span> : null}
            </span>
        ),
    },
    { key: 'old', label: '적힌 주소', isPriority: true, render: ({ old }) => renderAddress(old) },
    { key: 'new', label: '새 주소', render: ({ new: address }) => (address ? renderAddress(address) : '없음') },
    { key: 'state', label: '상태', className: 'whitespace-nowrap', render: ({ state }) => STATE_LABEL[state] },
]

/** Where texts still have the former address of a file, and what gives old pictures their new one. */
export const DriveAddressList: FC<DriveAddressListProps> = ({ canMove }) => {
    const { data, isError, isFetching, refetch } = useQuery(writtenAddressListQueryOptions())
    const { mutate: move, data: progress, isPending } = useMoveFiles()

    const handleDownload = () => {
        const content = JSON.stringify(data, null, JSON_INDENT)
        downloadBlob(new Blob([content], { type: 'application/json' }), FILE_NAME)
    }

    const renderProgress = () => {
        if (isPending) return '복사하는 중'
        if (progress === undefined) return '예전 그림을 새 주소로도 열리게 복사합니다. 예전 주소는 그대로 열립니다.'

        const missing = progress.missing.length > 0 ? `, 저장소에 없는 그림 ${formatCount(progress.missing.length)}개` : ''
        return `그림 ${formatCount(progress.moved)}개를 복사했습니다. 남은 그림 ${formatCount(progress.left)}개${missing}`
    }

    return (
        <ConsolePage
            title='예전 주소'
            end={data && data.length > 0 ? <BarButton label='목록 받기' icon={<Download />} tone='primary' onClick={handleDownload} /> : undefined}
            bottom={
                <ListFooter
                    {...ADDRESS}
                    pagination={data && { total: data.length }}
                    hasFailed={isError}
                    note='메모와 메일의 본문은 주인만 볼 수 있어 넣지 않습니다.'
                />
            }>
            <div className='flex grow flex-col'>
                {canMove ? (
                    <div className='flex min-h-14 shrink-0 items-stretch border-b border-border bg-card'>
                        <div className='flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5'>
                            <p className='text-xs font-semibold'>새 주소로 복사</p>
                            <p role='status' className='text-2xs leading-4 text-muted-foreground'>
                                {renderProgress()}
                            </p>
                        </div>
                        <div className='flex w-20 shrink-0 border-s border-border *:flex-1'>
                            <BarButton
                                label='복사'
                                aria-label='예전 그림을 새 주소로 복사'
                                isBusy={isPending}
                                busyLabel='복사하는 중'
                                onClick={() => move()}
                            />
                        </div>
                    </div>
                ) : null}
                <ResourceTable
                    {...ADDRESS}
                    label='예전 주소 목록'
                    columns={COLUMNS}
                    rows={data}
                    getRowId={({ place, id, old }) => `${place}-${id}-${old}`}
                    getRowName={({ old }) => old}
                    empty={{ title: '고칠 주소가 없습니다', icon: <Link2 /> }}
                    hasFailed={isError}
                    isRefreshing={isFetching && data !== undefined}
                    onRetry={() => refetch()}
                />
            </div>
        </ConsolePage>
    )
}
