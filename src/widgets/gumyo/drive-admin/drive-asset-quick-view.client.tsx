'use client'

import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AdminDriveAsset } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { DriveVisibilityBadge } from '@features/gumyo/drive-label/drive-visibility-badge'
import { StorageTierText } from '@features/gumyo/drive-label/storage-tier-text'
import { UploadStatusBadge } from '@features/gumyo/drive-label/upload-status-badge'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { ROOT_FOLDER_NAME } from '@shared/gumyo/constants/label'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { DRIVE_MOVE_LIST_PATH } from '@widgets/gumyo/drive-admin/drive-admin-query'

type DriveAssetQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & {
    asset: AdminDriveAsset
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

export const DriveAssetQuickView: FC<DriveAssetQuickViewProps> = ({ asset, canOpenUsers, ...props }) => (
    <QuickView
        {...props}
        title={asset.originalName}
        description='파일 요약'
        items={[
            {
                id: 'owner',
                label: '소유자',
                value: (
                    <span className='inline-flex max-w-full'>
                        <UserCell userId={asset.userId} email={asset.userEmail} canOpenUsers={canOpenUsers} />
                    </span>
                ),
            },
            { id: 'folder', label: '폴더', value: asset.folderName ?? ROOT_FOLDER_NAME },
            { id: 'type', label: '형식', value: asset.mimeType, isMono: true },
            { id: 'size', label: '크기', value: formatFileSize(asset.sizeBytes), isMono: true },
            { id: 'tier', label: '저장 위치', value: <StorageTierText storageTiers={asset.storageTiers} /> },
            { id: 'status', label: '상태', value: <UploadStatusBadge status={asset.uploadStatus} /> },
            { id: 'visibility', label: '공개', value: <DriveVisibilityBadge isPublic={asset.isPublic} /> },
            { id: 'access', label: '조회 수', value: formatCount(asset.accessCount), isMono: true },
            { id: 'last-viewed', label: '마지막 조회', value: asset.lastViewedAt ? <Timestamp value={asset.lastViewedAt} /> : '조회 없음' },
            { id: 'created', label: '만든 시각', value: <Timestamp value={asset.createdAt} /> },
        ]}>
        <div className='flex shrink-0 border-b border-border'>
            <Button asChild variant='ghost' size='bar' className='h-10 flex-1'>
                <Link href={createListHref(DRIVE_MOVE_LIST_PATH, { assetId: asset.id }, {})} prefetch={false}>
                    이동 기록 보기
                </Link>
            </Button>
        </div>
    </QuickView>
)
