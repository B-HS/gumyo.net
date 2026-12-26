import 'server-only'
import { apiTokenListSchema } from '@entities/trip/developer-api/token.validate'
import { readTripAsViewer } from '@shared/trip/server/hub'

/** Reads the tokens of the visitor, revoked ones included. */
export const readApiTokens = async () => (await readTripAsViewer('/developer-tokens', apiTokenListSchema)).items
