import type { MemberRole } from '@shared/trip/constants/trip'

export const canEdit = (role: MemberRole | null) => role === 'owner' || role === 'editor'

export const canManage = (role: MemberRole | null) => role === 'owner'
