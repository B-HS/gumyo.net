import { describe, expect, test } from 'bun:test'
import {
    createAiComboKey,
    formatAiWeaknessDelta,
    formatAiWeaknessValue,
    isAiResidualGoalKey,
    isAiTrainingPositionalKey,
    splitAiWeaknessKey,
} from '@shared/rbms/lib/ai-weakness-key'

describe('약점 키', () => {
    test.each([
        ['tag:trill', 'tag', ['trill']],
        ['solo:scratch_mixed', 'solo', ['scratch_mixed']],
        ['combo:scratch_mixed+ln_release_then_hit', 'combo', ['scratch_mixed', 'ln_release_then_hit']],
        ['lane:S', 'lane', ['S']],
        ['bpm:150-170', 'bpm', ['150-170']],
        ['fatigue', 'fatigue', []],
        ['gauge_context:dense', 'gauge_context', ['dense']],
    ] as const)('%s 를 종류와 인자로 나눈다', (key, kind, parts) => {
        expect(splitAiWeaknessKey(key)).toEqual({ kind, parts: [...parts] })
    })

    test.each(['unknown:trill', 'trill', ':trill', ''])('%p 는 문법에 맞지 않는다', (key) => {
        expect(splitAiWeaknessKey(key)).toBeNull()
    })

    test('조합 키는 앞의 태그를 먼저 쓴다', () => {
        expect(createAiComboKey('chord_2', 'dense')).toBe('combo:chord_2+dense')
    })

    test('레인과 손만 배치 옵션의 영향을 받는다', () => {
        expect(['lane:1', 'lane:S', 'hand:left', 'hand:scratch'].every(isAiTrainingPositionalKey)).toBe(true)
        expect(['tag:trill', 'combo:trill+stair', 'timing:jack', 'density:limit', 'fatigue', 'nothing'].some(isAiTrainingPositionalKey)).toBe(false)
    })

    test('밀도 한계, 타이밍, 실패 직전의 패턴은 비율 목표로 삼지 못한다', () => {
        expect(['tag:trill', 'fatigue', 'density:sustained'].every(isAiResidualGoalKey)).toBe(true)
        expect(['density:limit', 'timing:jack', 'bp_context:stair', 'nothing'].some(isAiResidualGoalKey)).toBe(false)
    })
})

describe('약점 값', () => {
    test('종류와 단위에 맞게 쓴다', () => {
        expect(formatAiWeaknessValue('tag:trill', 'ex_residual', -0.0425)).toBe('-4.3%p')
        expect(formatAiWeaknessValue('timing:jack', 'ms', 3)).toBe('+3.0 ms')
        expect(formatAiWeaknessValue('density:limit', 'nps', 14.5)).toBe('14.5 NPS')
        expect(formatAiWeaknessValue('bp_context:stair', 'ratio', 1.5)).toBe('×1.50')
        expect(formatAiWeaknessValue('tag:trill', 'ex_residual', null)).toBe('—')
    })

    test('차이에는 밀도에도 부호를 붙인다', () => {
        expect(formatAiWeaknessDelta('tag:trill', 'ex_residual', 0.04)).toBe('+4.0%p')
        expect(formatAiWeaknessDelta('tag:trill', 'ex_residual', -0.025)).toBe('-2.5%p')
        expect(formatAiWeaknessDelta('timing:jack', 'ms', -1.25)).toBe('-1.3 ms')
        expect(formatAiWeaknessDelta('density:limit', 'nps', 1.5)).toBe('+1.5 NPS')
        expect(formatAiWeaknessDelta('density:limit', 'nps', null)).toBe('—')
    })
})
