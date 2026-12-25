import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { FormProvider } from 'react-hook-form'
import type { EditorSession } from '@features/blog/editor/editor.type'
import { EditorCategoryField } from '@features/blog/editor/editor-category-field.client'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { EditorTagField } from '@features/blog/editor/editor-tag-field.client'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'
import { useEditorForm } from '@features/blog/editor/use-editor-form'
import { createEditorSession } from '@tests/support/create-editor-session'

const CATEGORY_OPTIONS = [
    { categoryId: 1, category: '개발', postCount: 3 },
    { categoryId: 2, category: '일상', postCount: 0 },
]
const TAG_OPTIONS = [
    { tagId: 11, tag: 'react', postCount: 2 },
    { tagId: 12, tag: 'css', postCount: 1 },
]

type SampleProps = { values: Partial<EditorFormValues>; session: Partial<EditorSession>; onValues: (values: EditorFormValues) => void }

const Sample: FC<SampleProps> = ({ values, session, onValues }) => {
    const form = useEditorForm({ ...EMPTY_EDITOR_VALUES, ...values })

    return (
        <EditorSessionContext value={createEditorSession({ categoryOptions: CATEGORY_OPTIONS, tagOptions: TAG_OPTIONS, ...session })}>
            <FormProvider {...form}>
                <EditorCategoryField />
                <EditorTagField />
                <button type='button' onClick={() => onValues(form.getValues())}>
                    값 읽기
                </button>
                <button type='button' onClick={() => void form.trigger('categoryId', { shouldFocus: true })}>
                    검사
                </button>
            </FormProvider>
        </EditorSessionContext>
    )
}

const renderFields = (values: Partial<EditorFormValues> = {}, session: Partial<EditorSession> = {}) => {
    const onValues = mock((current: EditorFormValues) => current)
    render(<Sample values={values} session={session} onValues={onValues} />)

    return () => {
        fireEvent.click(screen.getByRole('button', { name: '값 읽기', hidden: true }))
        return onValues.mock.lastCall?.[0]
    }
}

const getTrigger = (name: string) => screen.getByRole('combobox', { name, hidden: true })
const open = (name: string) => act(async () => fireEvent.click(getTrigger(name)))
const choose = (name: string | RegExp) => act(async () => fireEvent.click(screen.getByRole('option', { name })))
const search = (name: string, value: string) => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } })

test('카테고리를 고르면 숫자 id 로 저장되고 목록이 닫힌다', async () => {
    const readValues = renderFields()
    await open('카테고리')
    await choose(/개발/)

    expect(readValues()?.categoryId).toBe(1)
    expect(getTrigger('카테고리').textContent).toBe('개발')
    expect(screen.queryByRole('listbox')).toBeNull()
})

test('카테고리 오류는 여는 버튼에 이어지고 포커스가 간다', async () => {
    renderFields()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '검사' })))
    const trigger = getTrigger('카테고리')

    expect(document.activeElement).toBe(trigger)
    expect(trigger.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(trigger.getAttribute('aria-describedby') ?? '')?.textContent).toBe('카테고리를 선택하세요')
})

test('새 카테고리는 만든 뒤에 고르고 만들지 못하면 지금 값을 둔다', async () => {
    const addCategory = mock(async (label: string) => (label === '여행' ? CATEGORY_OPTIONS[1] : null))
    const readValues = renderFields({ categoryId: 1 }, { addCategory })

    await open('카테고리')
    search('카테고리 검색', '실패')
    await choose('"실패" 추가')
    expect(readValues()?.categoryId).toBe(1)

    await open('카테고리')
    search('카테고리 검색', '여행')
    await choose('"여행" 추가')
    expect(readValues()?.categoryId).toBe(2)
})

test('태그를 여러 개 고르고 칩으로 뺀다', async () => {
    const readValues = renderFields({ tagIds: [12] })
    await open('태그')
    await choose(/react/)
    expect(readValues()?.tagIds).toEqual([12, 11])
    await act(async () => fireEvent.keyDown(screen.getByRole('combobox', { name: '태그 검색' }), { key: 'Escape' }))

    const chosenTags = within(screen.getByRole('list', { name: '선택한 태그' }))
    expect(chosenTags.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(['#css', '#react'])
    fireEvent.click(chosenTags.getByRole('button', { name: '태그 css 빼기' }))
    expect(readValues()?.tagIds).toEqual([11])
})

test('만든 태그가 이미 고른 태그면 두 번 넣지 않는다', async () => {
    const readValues = renderFields({ tagIds: [11] }, { addTag: async () => TAG_OPTIONS[0] })
    await open('태그')
    search('태그 검색', 'React.js')
    await choose('"React.js" 추가')

    expect(readValues()?.tagIds).toEqual([11])
})
