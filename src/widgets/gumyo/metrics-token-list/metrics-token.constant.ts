import type { MetricsTokenScope } from '@entities/gumyo/metrics-token/metrics-token.schema'

export const METRICS_TOKEN_SCOPE_LABEL = { client: '수집 전용', admin: '관리' } as const satisfies Record<MetricsTokenScope, string>
