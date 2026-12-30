import { QUERY_KEY } from '@shared/query/query-key'

/** Every query that belongs to the signed-in user of the hub. Pass them to `useSignOut`, so nothing of that user is left for the next one. */
export const HUB_VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL, QUERY_KEY.HUB_CALENDAR.ALL, QUERY_KEY.AI.ALL, QUERY_KEY.DRIVE.ALL]
