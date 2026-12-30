import { createHubUrl } from '@shared/api/hub-url'
import { SITES } from '@shared/constants/site'

export const CONNECT_APPS = ['claudeCode', 'codex', 'vscode', 'other'] as const
export type ConnectApp = (typeof CONNECT_APPS)[number]

/** What the hub lets a token do with the memos, and the tools that an app gets with it. */
export const CONNECT_TOOLS = {
    read: ['search_memos', 'find_passages', 'list_memos', 'list_tags', 'read_memo', 'read_database', 'query_rows'],
    write: [
        'create_memo',
        'write_quick_note',
        'append_to_memo',
        'replace_in_memo',
        'rewrite_memo',
        'update_memo',
        'move_memo',
        'set_values',
        'restore_memo',
    ],
    delete: ['trash_memo'],
} as const

export const TOKENS_HREF = `${SITES.gumyo.origin}/manage/api-tokens`

const NAME = 'memo'
const TOKEN_VARIABLE = 'MEMO_API_TOKEN'

export const getConnectUrl = () => createHubUrl('/api/memo/mcp')

const writeJson = (value: unknown) => JSON.stringify(value, null, 2)

/** What has to be written into an app. `token` stands where the user puts their token. */
export const writeSnippet = (app: ConnectApp, token: string) => {
    const url = getConnectUrl()
    if (app === 'claudeCode') return `claude mcp add --transport http ${NAME} ${url} --header "Authorization: Bearer ${token}"`
    if (app === 'codex') return [`[mcp_servers.${NAME}]`, `url = "${url}"`, `bearer_token_env_var = "${TOKEN_VARIABLE}"`].join('\n')
    if (app === 'vscode')
        return writeJson({
            inputs: [{ type: 'promptString', id: 'memo-token', description: token, password: true }],
            servers: { [NAME]: { type: 'http', url, headers: { Authorization: 'Bearer ${input:memo-token}' } } },
        })
    return writeJson({ mcpServers: { [NAME]: { url, headers: { Authorization: `Bearer ${token}` } } } })
}
