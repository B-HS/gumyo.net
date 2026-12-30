import type { DriveNameIssue } from '@entities/drive/drive.name'
import type { DriveKind, UploadStatus } from '@entities/drive/drive.type'
import type { DriveMoveAction, StorageTier } from '@entities/gumyo/drive-admin/drive-admin.schema'

export const STORAGE_TIER_LABEL = {
    'fast': '빠른 저장소',
    'google-drive': 'Google Drive',
} as const satisfies Record<StorageTier, string>

export const DRIVE_KIND_LABEL = {
    image: '그림',
    document: '문서',
    video: '동영상',
    audio: '소리',
    archive: '압축',
    other: '그 밖',
} as const satisfies Record<DriveKind, string>

export const DRIVE_NAME_ISSUE_LABEL = {
    'invalid': '쓸 수 없는 이름입니다.',
    'too-long': '255자까지 쓸 수 있습니다.',
} as const satisfies Record<DriveNameIssue, string>

export const UPLOAD_STATUS_LABEL = {
    preparing: '준비',
    uploading: '올리는 중',
    ready: '완료',
    failed: '실패',
} as const satisfies Record<UploadStatus, string>

export const DRIVE_MOVE_ACTION_LABEL = {
    promote_l1: '올리기',
    evict_l1: '내리기',
} as const satisfies Record<DriveMoveAction, string>
