import * as authSchema from '@shared/trip/server/db/schema/auth'
import * as aiSchema from '@shared/trip/server/db/schema/ai'
import * as communitySchema from '@shared/trip/server/db/schema/community'
import * as tripSchema from '@shared/trip/server/db/schema/trip'
import * as developerApiSchema from '@shared/trip/server/db/schema/developer-api'

export const schema = { ...authSchema, ...aiSchema, ...communitySchema, ...tripSchema, ...developerApiSchema }
