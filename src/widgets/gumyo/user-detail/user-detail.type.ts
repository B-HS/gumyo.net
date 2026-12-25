/** What the viewer may see and do on the screen of a user. */
export type UserDetailAccess = {
    canListUsers: boolean
    canSetRoles: boolean
    canUpdateQuota: boolean
    canBan: boolean
    canListSessions: boolean
    canRevokeSessions: boolean
    canReadLogs: boolean
    canReadMail: boolean
    canReadCalendar: boolean
    canReadDrive: boolean
    canReadComments: boolean
}
