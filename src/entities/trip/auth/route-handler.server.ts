import 'server-only'
import { createRouteErrorHandler } from '@shared/server/route-handler'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'

export const withRouteErrorHandling = createRouteErrorHandler({ messages: ERROR_MESSAGE })
