type ContentResource =
    | 'api-token'
    | 'post'
    | 'comment'
    | 'taxonomy'
    | 'image'
    | 'site'
    | 'message'
    | 'resume'
    | 'weather'
    | 'log'
    | 'device-key'
    | 'metrics'
    | 'mail'
    | 'calendar'
    | 'drive'
    | 'spotify'
    | 'ai'
type UserAction = 'get' | 'list' | 'create' | 'update' | 'delete' | 'set-role' | 'set-email' | 'ban' | 'impersonate'

/** What the hub lets a role do, with the names of the hub. */
export type ConsolePermission =
    'dashboard:read' | `${ContentResource}:${'read' | 'write' | 'delete'}` | `user:${UserAction}` | `session:${'list' | 'revoke' | 'delete'}`

export type ConsolePermissions = Readonly<Record<string, readonly string[]>>

/** Tells whether the `permissions` of a hub session contain `permission`. Screens decide with this and never compare role names. */
export const hasPermission = (permissions: ConsolePermissions, permission: ConsolePermission) => {
    const [resource, action] = permission.split(':')
    return Object.entries(permissions).some(([name, actions]) => name === resource && actions.some((allowed) => allowed === action))
}
