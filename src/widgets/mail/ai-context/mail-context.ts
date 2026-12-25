import type { MailContextState } from '@entities/mail/ai-session/ai-session.schema'

type DeriveMailContextInput = {
    hasMessageSelected: boolean
    isThread: boolean
    threadCount: number
    domain: string | null
    domainCount: number
    folderName: string | null
    folderCount: number
}

export const deriveMailContextState = (input: DeriveMailContextInput): MailContextState => {
    if (input.hasMessageSelected) {
        if (input.isThread) return { kind: 'thread', count: input.threadCount }
        if (input.domain) return { kind: 'domain', domain: input.domain, count: input.domainCount }
        return { kind: 'none' }
    }
    if (input.folderName) return { kind: 'folder', folderName: input.folderName, count: input.folderCount }
    return { kind: 'none' }
}
