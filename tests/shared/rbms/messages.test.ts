import { describe, expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import { AI_GOAL_KINDS } from '@entities/rbms/ai-goal/ai-goal.schema'
import { AI_GREEN_DIRECTIONS, AI_OFFSET_DIRECTIONS } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import { AI_RECORD_QUERY_FIELDS, AI_RECORD_QUERY_OPS, AI_RECORD_QUERY_SORT_FIELDS } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import {
    AI_TRAINING_CORRECTION_FIELDS,
    AI_TRAINING_INTENSITIES,
    AI_TRAINING_LANE_HINTS,
    AI_TRAINING_PATTERN_KINDS,
} from '@entities/rbms/ai-training/ai-training.schema'
import { AI_DATA_NEEDS, AI_EVIDENCE_GRADES, AI_PROVIDERS } from '@entities/rbms/ai/ai.schema'
import { AI_PATTERN_TAGS } from '@shared/rbms/constants/ai-weakness'
import { AI_HUB_TABS } from '@shared/rbms/lib/ai-path'
import en from '@shared/rbms/messages/en.json'
import ja from '@shared/rbms/messages/ja.json'
import ko from '@shared/rbms/messages/ko.json'

const ARGUMENT = /\{\s*([A-Za-z0-9_]+)/g
const QUOTED = /''|'[^']*'/g
const TAG = /<([A-Za-z][A-Za-z0-9]*)>/g
const SAMPLES = [1, 1234]

const listTexts = (value: object, prefix = ''): [string, string][] =>
    Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'string' ? [[`${prefix}${key}`, child] as [string, string]] : listTexts(child, `${prefix}${key}.`),
    )

const listNames = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map(([, name = '']) => name)

describe.each([
    ['ko', ko],
    ['ja', ja],
    ['en', en],
] as const)('%s 의 문구', (locale, messages) => {
    test('모두 단수와 복수의 값으로 읽힌다', () => {
        const failures = listTexts(messages).flatMap(([key, text]) =>
            SAMPLES.flatMap((sample) => {
                const errors: string[] = []
                const translate = createTranslator({
                    locale,
                    timeZone: 'UTC',
                    messages: { text },
                    onError: ({ code }) => {
                        errors.push(`${key}: ${code}`)
                    },
                })
                const values = Object.fromEntries([
                    ...listNames(text, ARGUMENT).map((name) => [name, sample]),
                    ...listNames(text.replace(QUOTED, ''), TAG).map((name) => [name, (chunks: string) => chunks]),
                ])
                const result = translate.markup('text', values)
                return /[{}]/.test(result) || result.trim() === '' ? [...errors, `${key}: ${result}`] : errors
            }),
        )

        expect(failures).toEqual([])
    })

    test('서버와 정한 값마다 이름이 있다', () => {
        const { ai } = messages.pages

        expect(Object.keys(ai.hubTab)).toEqual([...AI_HUB_TABS])
        expect(Object.keys(ai.patternTag)).toEqual([...AI_PATTERN_TAGS])
        expect(Object.keys(ai.evidence)).toEqual([...AI_EVIDENCE_GRADES])
        expect(Object.keys(ai.providerNote)).toEqual([...AI_PROVIDERS])
        expect(Object.keys(ai.queryField)).toEqual([...AI_RECORD_QUERY_FIELDS])
        expect(Object.keys(ai.queryValueHint)).toEqual([...AI_RECORD_QUERY_FIELDS])
        expect(Object.keys(ai.queryOp).toSorted()).toEqual([...AI_RECORD_QUERY_OPS].toSorted())
        expect(Object.keys(ai.querySort)).toEqual([...AI_RECORD_QUERY_SORT_FIELDS])
        expect(Object.keys(ai.offsetDirection)).toEqual([...AI_OFFSET_DIRECTIONS])
        expect(Object.keys(ai.greenDirection)).toEqual([...AI_GREEN_DIRECTIONS])
        expect(Object.keys(ai.goalForm.goalKind)).toEqual([...AI_GOAL_KINDS])
        expect(Object.keys(ai.dataNeed).toSorted()).toEqual(['fallback', ...AI_DATA_NEEDS].toSorted())
        expect(Object.keys(ai.training.kind).toSorted()).toEqual([...AI_TRAINING_PATTERN_KINDS].toSorted())
        expect(Object.keys(ai.training.laneHint).toSorted()).toEqual([...AI_TRAINING_LANE_HINTS].toSorted())
        expect(Object.keys(ai.training.corrections.field).toSorted()).toEqual([...AI_TRAINING_CORRECTION_FIELDS].toSorted())
        AI_TRAINING_INTENSITIES.forEach((intensity) => expect(ai.training.form.intensity[intensity].name).not.toBe(''))
    })
})
