import type { AssignableRole } from '@entities/trip/trip/trip.type'

export const ASSIGNABLE_ROLES = ['editor', 'viewer'] as const satisfies readonly AssignableRole[]
