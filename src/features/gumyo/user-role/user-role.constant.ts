import type { UserRole } from '@entities/gumyo/user/user.schema'

export const USER_ROLE_LABEL = {
    admin: '관리자',
    editor: '편집자',
    operator: '운영자',
    user: '사용자',
} as const satisfies Record<UserRole, string>
