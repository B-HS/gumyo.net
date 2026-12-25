import { isAdminRole } from '@shared/lib/is-admin-role'

export type ContentViewer = { id: string; role?: string | null }

export const isAdminViewer = (viewer: ContentViewer | null) => isAdminRole(viewer?.role)

export const isAuthor = (viewer: ContentViewer | null, authorId: string) => viewer?.id === authorId

export const canManageContent = (viewer: ContentViewer | null, authorId: string) => isAuthor(viewer, authorId) || isAdminViewer(viewer)
