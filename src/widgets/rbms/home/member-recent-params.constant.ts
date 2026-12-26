import type { PlayerRecentParams } from '@entities/rbms/player/player.schema'
import { DASHBOARD_RECENT_PLAYS_LIMIT } from '@shared/rbms/constants/dashboard'

export const MEMBER_RECENT_PARAMS = { page: 1, limit: DASHBOARD_RECENT_PLAYS_LIMIT } as const satisfies PlayerRecentParams
