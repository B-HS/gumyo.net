import { queryOptions } from '@tanstack/react-query'
import { getMetricsDevices, getMetricsTokens, issueMetricsToken, revokeMetricsToken } from '@entities/gumyo/metrics-token/metrics-token.api'
import type { HubRequest } from '@shared/api/client-fetch'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useSecretMutation } from '@shared/gumyo/hooks/use-secret-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const { METRICS_DEVICES, METRICS_TOKENS } = CONSOLE_QUERY_KEY

export const metricsTokensQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: METRICS_TOKENS.ALL, queryFn: () => getMetricsTokens(request) })

export const metricsDevicesQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: METRICS_DEVICES.ALL, queryFn: () => getMetricsDevices(request) })

export const useIssueMetricsToken = () => useSecretMutation({ mutationFn: issueMetricsToken, invalidate: [METRICS_TOKENS.ALL] })

/** Takes the ID of a token. */
export const useRevokeMetricsToken = () =>
    useConsoleMutation({
        mutationFn: revokeMetricsToken,
        invalidate: [METRICS_TOKENS.ALL],
        successMessage: '토큰을 폐기했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '토큰을 폐기하지 못했습니다.'),
    })
