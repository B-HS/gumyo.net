'use client'

import { useQuery } from '@tanstack/react-query'
import { Copy, Ellipsis, Folder, FolderInput, PencilLine } from 'lucide-react'
import { type FC, type ReactNode, useState } from 'react'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { getFolderPath } from '@entities/drive/drive.folder'
import { assetDetailQueryOptions, assetListQueryOptions, folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveAsset, DriveAssetDetail, DriveFolderContent, UploadStatus } from '@entities/drive/drive.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { DRIVE_KIND_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { DriveVisibilityBadge } from '@features/gumyo/drive-label/drive-visibility-badge'
import { StorageTierText } from '@features/gumyo/drive-label/storage-tier-text'
import { UploadStatusBadge } from '@features/gumyo/drive-label/upload-status-badge'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { RecordColumns } from '@features/gumyo/record-detail/record-columns'
import { RecordHeader } from '@features/gumyo/record-detail/record-header'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { copyText } from '@shared/lib/copy-text'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { formatCount } from '@shared/ui/format-count'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { ROOT_FOLDER_NAME } from '@widgets/gumyo/asset-detail/asset-detail.constant'
import { type AssetDialog, AssetDialogs } from '@widgets/gumyo/asset-detail/asset-dialogs.client'
import { AssetMissing } from '@widgets/gumyo/asset-detail/asset-missing'
import { AssetPreview } from '@widgets/gumyo/asset-detail/asset-preview.client'
import { useAssetChanges } from '@widgets/gumyo/asset-detail/use-asset-changes'
import { ASSET_LIST_PATH, assetListSchema, toAssetListQuery } from '@widgets/gumyo/asset-list/asset-list-query'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'

export type AssetDetailProps = { assetId: number; userId: string; listSearch: string | undefined }

const SKELETON_ROW_COUNT = 8
const PATH_SEPARATOR = ' / '
const COPY_LABEL = '공개 주소 복사'
const COPY_MESSAGES = { success: '공개 주소 복사됨', error: '공개 주소 복사 실패' }

const DOWNLOAD_BLOCK_REASON = {
    preparing: '올리기가 끝나면 내려받을 수 있습니다.',
    uploading: '올리기가 끝나면 내려받을 수 있습니다.',
    failed: '올리지 못한 파일은 내려받을 수 없습니다.',
    ready: undefined,
} as const satisfies Record<UploadStatus, string | undefined>

const getCopyBlockReason = ({ isPublic, publicUrl }: DriveAssetDetail) => {
    if (publicUrl !== null) return undefined
    return isPublic ? '지금은 공개 주소가 없습니다.' : '공개한 파일만 주소가 있습니다.'
}

const createFacts = ({ kind, sizeBytes, accessCount, lastViewedAt }: DriveAssetDetail) => [
    { id: 'kind', label: '종류', value: DRIVE_KIND_LABEL[kind] },
    { id: 'size', label: '크기', value: formatFileSize(sizeBytes) },
    { id: 'access', label: '조회 수', value: formatCount(accessCount) },
    {
        id: 'last-viewed',
        label: '마지막 조회',
        value: lastViewedAt ? <Timestamp value={lastViewedAt} /> : '조회 없음',
        isMuted: lastViewedAt === null,
    },
]

const createProperties = (asset: DriveAssetDetail, folderPath: ReactNode) => [
    { id: 'type', label: '형식', value: asset.mimeType, isMono: true },
    { id: 'folder', label: '폴더', value: folderPath },
    { id: 'tier', label: '저장 위치', value: asset.storageTiers === '' ? '없음' : <StorageTierText storageTiers={asset.storageTiers} /> },
    { id: 'address', label: '공개 주소', value: getCopyBlockReason(asset) ?? '있음' },
    { id: 'created', label: '만든 시각', value: <Timestamp value={asset.createdAt} /> },
    { id: 'updated', label: '고친 시각', value: <Timestamp value={asset.updatedAt} /> },
]

const getFolderText = (folders: readonly DriveFolderContent[], folderId: string | null) => {
    if (folderId === null) return ROOT_FOLDER_NAME

    const path = getFolderPath(folders, folderId)
    return path.length === 0 ? '알 수 없음' : [ROOT_FOLDER_NAME, ...path.map(({ name }) => name)].join(PATH_SEPARATOR)
}

export const AssetDetail: FC<AssetDetailProps> = ({ assetId, userId, listSearch }) => {
    const [openDialog, setOpenDialog] = useState<AssetDialog | null>(null)

    const { data: asset, error, isFetching, refetch } = useQuery(assetDetailQueryOptions(userId, assetId, { isTracked: false }))
    const { data: folders, isError: hasFoldersFailed } = useQuery(folderTreeQueryOptions(userId))
    const { listHref, ...neighbors } = useRecordNeighbors({
        recordId: assetId,
        listSearch,
        listPath: ASSET_LIST_PATH,
        schema: assetListSchema,
        createOptions: (query) => assetListQueryOptions(userId, toAssetListQuery(query)),
        getId: ({ id }: DriveAsset) => id,
        createPath: (id) => `${ASSET_LIST_PATH}/${id}`,
    })
    const { download, ...changes } = useAssetChanges(assetId, { userId, listHref })

    if (isMissing(error)) return <AssetMissing listHref={listHref} />

    const renderFolderPath = (folderId: string | null) => {
        if (folders || folderId === null) return getFolderText(folders ?? [], folderId)
        return <span className='text-muted-foreground'>{hasFoldersFailed ? '알 수 없음' : '불러오는 중'}</span>
    }

    const copyAddress = ({ publicUrl }: DriveAssetDetail) => {
        if (publicUrl !== null) void copyText(publicUrl, COPY_MESSAGES)
    }

    const createMenuItems = (target: DriveAssetDetail): ActionMenuItem[] => [
        { key: 'rename', label: '이름 바꾸기', icon: <PencilLine />, onSelect: () => setOpenDialog('rename') },
        { key: 'move', label: '이동', icon: <FolderInput />, onSelect: () => setOpenDialog('move') },
        { key: 'copy', label: COPY_LABEL, icon: <Copy />, isDisabled: target.publicUrl === null, onSelect: () => copyAddress(target) },
        {
            key: 'same-folder',
            label: '이 폴더의 파일 보기',
            icon: <Folder />,
            href: createListHref(ASSET_LIST_PATH, {}, { folderId: target.folderId ?? DRIVE_ROOT_FOLDER_ID }),
        },
    ]

    const handleVisibilityChange = ({ isPublic }: DriveAssetDetail) => {
        if (isPublic) changes.changeVisibility.mutate(false)
        else setOpenDialog('publish')
    }

    return (
        <PageFrame
            back={{ href: listHref, label: '파일 목록' }}
            trail={<PageBarTrail label='현재 위치' items={[{ label: '파일', href: listHref }, { label: asset?.originalName ?? '파일 상세' }]} />}
            end={
                <>
                    <NeighborNav {...neighbors} />
                    {asset ? (
                        <ActionMenu
                            items={createMenuItems(asset)}
                            trigger={
                                <BarIconButton label='더보기'>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                        />
                    ) : null}
                </>
            }
            bottom={
                asset ? (
                    <BottomBar
                        className='max-md:sticky max-md:bottom-0 max-md:z-20'
                        status={<span className='truncate text-2xs text-muted-foreground'>{DOWNLOAD_BLOCK_REASON[asset.uploadStatus]}</span>}
                        actions={
                            <>
                                <BarIconButton
                                    label={COPY_LABEL}
                                    hint={getCopyBlockReason(asset)}
                                    tooltipSide='top'
                                    onClick={() => copyAddress(asset)}>
                                    <Copy aria-hidden='true' />
                                </BarIconButton>
                                <BarButton
                                    label='내려받기'
                                    tone='primary'
                                    disabled={asset.uploadStatus !== 'ready'}
                                    isBusy={download.isPending}
                                    onClick={() => download.mutate()}
                                />
                            </>
                        }
                    />
                ) : undefined
            }>
            {asset ? (
                <>
                    <RecordHeader
                        title={asset.originalName}
                        badges={
                            <>
                                <DriveVisibilityBadge isPublic={asset.isPublic} />
                                <UploadStatusBadge status={asset.uploadStatus} />
                            </>
                        }
                        facts={createFacts(asset)}
                    />
                    <RecordColumns
                        properties={createProperties(asset, renderFolderPath(asset.folderId))}
                        actions={
                            <RecordActions
                                items={[
                                    {
                                        id: 'visibility',
                                        label: asset.isPublic ? '비공개 전환' : '공개 전환',
                                        buttonLabel: asset.isPublic ? '비공개' : '공개',
                                        isBusy: changes.changeVisibility.isPending,
                                        onAction: () => handleVisibilityChange(asset),
                                    },
                                    {
                                        id: 'delete',
                                        label: '파일 삭제',
                                        buttonLabel: '삭제',
                                        isDestructive: true,
                                        onAction: () => setOpenDialog('delete'),
                                    },
                                ]}
                            />
                        }>
                        <Section title='미리 보기' className='grow'>
                            <AssetPreview key={asset.id} asset={asset} />
                        </Section>
                    </RecordColumns>
                    <AssetDialogs asset={asset} userId={userId} changes={changes} openDialog={openDialog} onOpenDialogChange={setOpenDialog} />
                </>
            ) : null}
            {!asset && error ? (
                <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' isRetrying={isFetching} onRetry={() => void refetch()} />
            ) : null}
            {!asset && !error ? <ListSkeleton label='불러오는 중' count={SKELETON_ROW_COUNT} /> : null}
        </PageFrame>
    )
}
