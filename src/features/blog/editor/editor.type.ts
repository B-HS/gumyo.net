import type { RefObject } from 'react'
import type { BlogImage, UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import type { CategoryItem } from '@entities/category/category.schema'
import type { POST_REQUIRED_FIELD_LABEL } from '@entities/post/post-status.constant'
import type { PostImageMeta, PostStatus, PostTagRef } from '@entities/post/post.schema'
import type { TagItem } from '@entities/tag/tag.schema'
import type { EDITOR_TABS, PUBLISH_MODES } from '@features/blog/editor/editor.constant'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import type { BodyEditorHandle } from '@features/blog/markdown-editor/markdown-editor.type'

export type EditorTab = (typeof EDITOR_TABS)[number]

export type EditorMode = 'create' | 'edit'

export type EditorPostStatus = 'unsaved' | PostStatus

export type PublishMode = (typeof PUBLISH_MODES)[number]

export type ScheduleInput = { mode: PublishMode; date: string; time: string }

export type EditorOperation = 'save' | 'publish' | 'unpublish' | 'discard' | 'reload'

export type ConflictIntent = Extract<EditorOperation, 'save' | 'publish' | 'unpublish'>

export type EditorRequiredField = keyof typeof POST_REQUIRED_FIELD_LABEL

export type EditorDraftProblem = { kind: 'invalid' } | { kind: 'incomplete'; fields: readonly EditorRequiredField[] }

export type EditorProblem =
    | { kind: 'error'; intent: EditorOperation; code: string; isExplicit: boolean }
    | { kind: 'conflict'; intent: ConflictIntent }
    | { kind: 'unconfirmed' }
    | EditorDraftProblem

export type SaveOutcome =
    | { status: 'saved' }
    | { status: 'skipped' }
    | { status: 'invalid'; problem: EditorDraftProblem }
    | { status: 'conflict' }
    | { status: 'unconfirmed' }
    | { status: 'failed'; code: string }

export type EditorSavedState = {
    postId: number | null
    status: EditorPostStatus
    publishedAt: string | null
    revision: string | null
    hasDraft: boolean
    draftSavedAt: string | null
    isPublicHidden: boolean
    createdAt: string | null
    updatedAt: string | null
}

export type EditorSnapshot = {
    saved: EditorSavedState
    values: EditorFormValues
    publicValues: EditorFormValues | null
    isDraftStale: boolean
    serverSavedAt: string | null
    commentCount: number
    categoryRefs: readonly Pick<CategoryItem, 'categoryId' | 'category'>[]
    tagRefs: readonly PostTagRef[]
    bodyImages: readonly PostImageMeta[]
}

export type EditorBackup = { values: EditorFormValues; savedAt: string; createKey?: string }

export type EditorBackupOffer = EditorBackup & { postId: number | null; isInputStarted: boolean }

export type EditorHandoff = {
    postId: number
    values: EditorFormValues
    activeTab: EditorTab
    schedule: ScheduleInput
    lastSavedAt: string | null
    conflict: { intent: ConflictIntent; revision: string | null } | null
    writtenAt: number
}

export type ImageListState = 'loading' | 'error' | 'ready'

export type UploadingImage = { id: string; name: string }

export type EditorCategoryOption = Pick<CategoryItem, 'categoryId' | 'category' | 'postCount'>

export type ImageDeleteOutcome = 'deleted' | 'inUse' | 'failed'

export type EditorSession = {
    mode: EditorMode
    saved: EditorSavedState
    operation: EditorOperation | null
    isSaving: boolean
    isDirty: boolean
    lastSavedAt: string | null
    problem: EditorProblem | null
    isDraftStale: boolean
    backupOffer: EditorBackupOffer | null
    commentCount: number
    previewNow: string
    schedule: ScheduleInput
    scheduleError: string | null
    setSchedule: (schedule: ScheduleInput) => void
    requestSaveNow: () => void
    requestPublish: () => void
    requestUnpublish: () => Promise<boolean>
    requestDiscardDraft: () => Promise<boolean>
    retryProblem: () => void
    dismissProblem: () => void
    reloadLatest: () => void
    overwriteConflict: () => void
    keepStaleDraft: () => void
    retryUnconfirmedCreate: () => void
    restoreBackup: () => void
    copyBackup: () => void
    dismissBackup: () => void
    markDeleted: () => void
    activeTab: EditorTab
    setActiveTab: (tab: EditorTab) => void
    categoryOptions: readonly EditorCategoryOption[]
    addCategory: (label: string) => Promise<EditorCategoryOption | null>
    tagOptions: readonly TagItem[]
    addTag: (label: string) => Promise<TagItem | null>
    bodyImages: readonly PostImageMeta[]
    images: readonly BlogImage[]
    uploadingImages: readonly UploadingImage[]
    imageListState: ImageListState
    retryImageList: () => void
    uploadImageFiles: (files: readonly File[]) => void
    uploadImageFile: (file: File) => Promise<UploadedBlogImage>
    deleteImage: (imageId: string, options?: { force?: boolean }) => Promise<ImageDeleteOutcome>
    bodyEditorRef: RefObject<BodyEditorHandle | null>
}
