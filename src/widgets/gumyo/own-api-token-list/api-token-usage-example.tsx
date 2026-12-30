import type { FC } from 'react'
import { UsageExample } from '@features/gumyo/credential-issue-dialog/usage-example'
import { createHubUrl } from '@shared/api/hub-url'

export type ApiTokenUsageExampleProps = { permissions: readonly string[] }

const TOKEN_PLACEHOLDER = '발급한_토큰'
/** Addresses that answer without parameters. */
const EXAMPLES = [
    { permission: 'own:calendar:read', path: '/api/calendar/groups' },
    { permission: 'own:drive:read', path: '/api/drive/assets' },
    { permission: 'own:mail:read', path: '/api/mail/accounts' },
    { permission: 'own:ai:read', path: '/api/ai/sessions' },
    { permission: 'own:resume:read', path: '/api/resume' },
    { permission: 'own:trender:read', path: '/api/trender/bookmarks' },
    { permission: 'all:post:read', path: '/api/blog/admin/posts' },
    { permission: 'all:dashboard:read', path: '/api/admin/dashboard' },
    { permission: 'all:log:read', path: '/api/logs' },
] as const
/** Open to everybody, so it works with any token. */
const OPEN_PATH = '/api/blog/posts'

/** One request that works with the issued token. The token itself is not in it. */
export const ApiTokenUsageExample: FC<ApiTokenUsageExampleProps> = ({ permissions }) => {
    const path = EXAMPLES.find(({ permission }) => permissions.includes(permission))?.path ?? OPEN_PATH
    const command = `curl -H 'Authorization: Bearer ${TOKEN_PLACEHOLDER}' '${createHubUrl(path)}'`

    return <UsageExample header='Authorization' credential='토큰을' command={command} />
}
