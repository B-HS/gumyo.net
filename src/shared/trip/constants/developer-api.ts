export const API_TOKEN_PREFIX = 'trip_pat_'
export const API_TOKEN_LABEL_MAX_LENGTH = 80

export const API_TOKEN_SCOPES = ['trips:read', 'trips:write', 'token:inspect'] as const
export type ApiTokenScope = (typeof API_TOKEN_SCOPES)[number]
