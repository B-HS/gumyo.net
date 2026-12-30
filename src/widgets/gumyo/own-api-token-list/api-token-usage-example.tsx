import type { FC } from 'react'
import { createHubUrl } from '@shared/api/hub-url'
import { createCopyMessages } from '@shared/gumyo/lib/create-copy-messages'
import { CopyButton } from '@shared/ui/copy-button'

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

    return (
        <div className='flex min-w-0 flex-col items-start gap-2'>
            <p className='text-2xs leading-relaxed text-muted-foreground'>
                요청의 <code className='font-mono text-foreground'>Authorization</code> 머리글에 토큰을 넣습니다.
            </p>
            <code translate='no' className='block w-full border border-border bg-muted/40 px-2.5 py-2 font-mono text-2xs leading-4 break-all'>
                {command}
            </code>
            <CopyButton text={command} label='예시 복사' messages={createCopyMessages('예시')} />
        </div>
    )
}
