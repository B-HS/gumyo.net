import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { WebResumeAdditionalExperience } from '@entities/web-resume/web-resume.type'
import { AdditionalExperience } from '@features/web-resume/additional-experience'
import { editText } from '@tests/support/edit-text'
import { ADDITIONAL_LABELS, createLocalizedText } from '@tests/support/web-resume'

const ITEMS: WebResumeAdditionalExperience[] = [
    { period: createLocalizedText('2025.10'), description: createLocalizedText('발표') },
    { period: createLocalizedText('2024.05'), description: createLocalizedText('모임') },
]

test('항목을 고치고 더하고 빼며, 더한 구역은 구역째 뺄 수 있다', () => {
    const [onItemsChange, onRemoveSection] = [mock<(items: WebResumeAdditionalExperience[]) => void>(), mock()]
    render(
        <AdditionalExperience
            label='그 밖의 경험'
            items={ITEMS}
            lang='ko'
            labels={ADDITIONAL_LABELS}
            edit={{ onLabelChange: () => undefined, onItemsChange, onRemoveSection }}
        />,
    )

    editText('그 밖의 경험 1 기간', '2025.11')
    editText('그 밖의 경험 2 내용', '운영')
    fireEvent.click(screen.getByRole('button', { name: '그 밖의 경험 1 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '그 밖의 경험 추가' }))
    fireEvent.click(screen.getByRole('button', { name: '그 밖의 경험 구역 삭제' }))

    const empty = { ko: '', en: '', jp: '' }
    expect(onItemsChange.mock.calls.map(([items]) => items)).toEqual([
        [{ ...ITEMS[0], period: { ...ITEMS[0].period, ko: '2025.11' } }, ITEMS[1]],
        [ITEMS[0], { ...ITEMS[1], description: { ...ITEMS[1].description, ko: '운영' } }],
        [ITEMS[1]],
        [...ITEMS, { period: empty, description: empty }],
    ])
    expect(onRemoveSection).toHaveBeenCalledTimes(1)
})
