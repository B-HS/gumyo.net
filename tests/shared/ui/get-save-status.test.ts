import { describe, expect, test } from 'bun:test'
import { getSaveStatus } from '@shared/ui/get-save-status'

const CLEAN = { isSaving: false, isDirty: false, isInvalid: false, problem: null, hasSaved: false } as const

describe('getSaveStatus', () => {
    test('저장 중이면 다른 상태보다 먼저 알린다', () => {
        expect(getSaveStatus({ isSaving: true, isDirty: true, isInvalid: true, problem: 'conflict', hasSaved: true })).toBe('saving')
    })

    test('고친 것이 없으면 저장한 적이 있는지만 본다', () => {
        expect(getSaveStatus(CLEAN)).toBe('clean')
        expect(getSaveStatus({ ...CLEAN, isInvalid: true, problem: 'failed', hasSaved: true })).toBe('saved')
    })

    test('충돌, 틀린 칸, 실패 차례로 알린다', () => {
        const dirty = { ...CLEAN, isDirty: true }
        expect(getSaveStatus({ ...dirty, isInvalid: true, problem: 'conflict' })).toBe('conflict')
        expect(getSaveStatus({ ...dirty, isInvalid: true, problem: 'failed' })).toBe('invalid')
        expect(getSaveStatus({ ...dirty, problem: 'failed' })).toBe('failed')
        expect(getSaveStatus(dirty)).toBe('dirty')
    })
})
