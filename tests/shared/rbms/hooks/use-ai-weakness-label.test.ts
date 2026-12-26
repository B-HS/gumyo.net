import { expect, test } from 'bun:test'
import {
    AI_DENSITY_PARTS,
    AI_HAND_KEYS,
    AI_LANE_NAMES,
    AI_PATTERN_TAGS,
    AI_SOFLAN_PHASES,
    AI_TRAINING_EDGE_KEYS,
} from '@shared/rbms/constants/ai-weakness'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { useAiPatternTagLabel, useAiTrainingFocusLabel, useAiWeaknessLabel } = await import('@shared/rbms/hooks/use-ai-weakness-label')

test('약점 키를 종류에 맞는 이름으로 쓴다', () => {
    const keys = ['tag:trill', 'combo:trill+stair', 'solo:jack', 'lane:3', 'lane:S', 'hand:left', 'bpm:150-170', 'density:limit', 'fatigue']

    expect(keys.map(useAiWeaknessLabel())).toEqual([
        '트릴',
        '트릴 + 계단',
        '연타 단독',
        '3번 레인',
        '스크래치 레인',
        '왼손(스크래치 제외 1~3)',
        'BPM 150-170',
        '밀도 한계',
        '곡 후반 체력',
    ])
})

test('서버가 보내는 모든 키에 문구가 있다', () => {
    const getLabel = useAiWeaknessLabel()
    const keys = [
        ...['tag', 'solo', 'timing', 'bp_context', 'gauge_context'].flatMap((kind) => AI_PATTERN_TAGS.map((tag) => `${kind}:${tag}`)),
        ...AI_LANE_NAMES.map((lane) => `lane:${lane}`),
        ...AI_HAND_KEYS.map((hand) => `hand:${hand}`),
        ...AI_SOFLAN_PHASES.map((phase) => `soflan:${phase}`),
        ...AI_DENSITY_PARTS.map((part) => `density:${part}`),
    ]

    expect(keys.filter((key) => getLabel(key) === key)).toEqual([])
})

test('문법 밖의 키와 모르는 태그는 그대로 보인다', () => {
    expect(['unknown:trill', 'hand:foot', 'soflan:x'].map(useAiWeaknessLabel())).toEqual(['unknown:trill', 'hand:foot', 'soflan:x'])
    expect(useAiPatternTagLabel()('new_tag')).toBe('new_tag')
})

test('훈련곡의 양 끝 구간에는 자기 이름이 있다', () => {
    const { edge } = ko.pages.ai.training

    expect([...AI_TRAINING_EDGE_KEYS, 'tag:jack'].map(useAiTrainingFocusLabel())).toEqual([edge.warmup, edge.cooldown, '연타'])
})
