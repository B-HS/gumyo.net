import { describe, it, expect } from 'bun:test'
import { deriveMailContextState } from '@widgets/mail/ai-context/mail-context'

const baseInput = {
    hasMessageSelected: false,
    isThread: false,
    threadCount: 0,
    domain: null as string | null,
    domainCount: 0,
    folderName: null as string | null,
    folderCount: 0,
}

describe('deriveMailContextState', () => {
    it('아무것도 선택하지 않으면 none 이다', () => {
        expect(deriveMailContextState(baseInput)).toEqual({ kind: 'none' })
    })

    it('메일 미선택 + 메일함 선택이면 folder 이다', () => {
        const state = deriveMailContextState({ ...baseInput, folderName: 'Inbox', folderCount: 12 })
        expect(state).toEqual({ kind: 'folder', folderName: 'Inbox', count: 12 })
    })

    it('메일 선택 + 스레드면 thread 이다', () => {
        const state = deriveMailContextState({
            ...baseInput,
            hasMessageSelected: true,
            isThread: true,
            threadCount: 3,
            domain: 'example.com',
            folderName: 'Inbox',
        })
        expect(state).toEqual({ kind: 'thread', count: 3 })
    })

    it('메일 선택 + 비스레드 + 도메인이면 domain 이다', () => {
        const state = deriveMailContextState({
            ...baseInput,
            hasMessageSelected: true,
            isThread: false,
            domain: 'example.com',
            domainCount: 5,
        })
        expect(state).toEqual({ kind: 'domain', domain: 'example.com', count: 5 })
    })

    it('메일 선택했지만 상세가 아직 없으면(도메인 미확정) none 이다', () => {
        const state = deriveMailContextState({ ...baseInput, hasMessageSelected: true })
        expect(state).toEqual({ kind: 'none' })
    })

    it('메일 선택은 메일함보다 우선한다', () => {
        const state = deriveMailContextState({
            ...baseInput,
            hasMessageSelected: true,
            domain: 'example.com',
            domainCount: 2,
            folderName: 'Inbox',
            folderCount: 99,
        })
        expect(state).toEqual({ kind: 'domain', domain: 'example.com', count: 2 })
    })
})
