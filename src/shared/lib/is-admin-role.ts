import { USER_ROLE } from '@shared/constants/auth'

export const isAdminRole = (role: string | null | undefined) => role === USER_ROLE.ADMIN
