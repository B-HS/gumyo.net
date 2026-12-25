export const LOG_PATH = '/log'

export const LOG_FIRST_PAGE = 1

export const createLogPagePath = (page: number) => (page <= LOG_FIRST_PAGE ? LOG_PATH : `${LOG_PATH}/page/${page}`)

export const createLogEntryId = (messageId: string) => `log-${messageId}`

export const createLogEntryPath = (messageId: string) => `${LOG_PATH}#${createLogEntryId(messageId)}`
