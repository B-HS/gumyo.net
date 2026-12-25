import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { WebResumeSkillGroup } from '@entities/web-resume/web-resume.type'
import { Skills } from '@features/web-resume/skills'
import { editText } from '@tests/support/edit-text'
import { createLocalizedText, SKILLS_LABELS } from '@tests/support/web-resume'

const GROUPS: WebResumeSkillGroup[] = [
    { name: createLocalizedText('화면'), items: ['React'] },
    { name: createLocalizedText('서버'), items: ['Hono'] },
]

test('그룹의 이름과 항목을 고치고 그룹을 더하고 뺀다', () => {
    const onGroupsChange = mock<(groups: WebResumeSkillGroup[]) => void>()
    render(<Skills label='기술' groups={GROUPS} lang='en' labels={SKILLS_LABELS} edit={{ onLabelChange: () => undefined, onGroupsChange }} />)

    editText('그룹 2 이름', 'Server')
    fireEvent.click(screen.getByRole('button', { name: '그룹 1 스킬 추가' }))
    fireEvent.click(screen.getByRole('button', { name: '그룹 1 삭제' }))
    fireEvent.click(screen.getByRole('button', { name: '그룹 추가' }))

    expect(onGroupsChange.mock.calls.map(([groups]) => groups)).toEqual([
        [GROUPS[0], { ...GROUPS[1], name: { ...GROUPS[1].name, en: 'Server' } }],
        [{ ...GROUPS[0], items: ['React', ''] }, GROUPS[1]],
        [GROUPS[1]],
        [...GROUPS, { name: { ko: '', en: '', jp: '' }, items: [] }],
    ])
})
