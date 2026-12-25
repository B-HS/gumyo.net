import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { FormProvider } from 'react-hook-form'
import type { EditorSession } from '@features/blog/editor/editor.type'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { EditorTitleField } from '@features/blog/editor/editor-title-field.client'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'
import { useEditorForm } from '@features/blog/editor/use-editor-form'
import { createEditorSession } from '@tests/support/create-editor-session'

const COMPOSITION_KEY_CODE = 229

const Sample: FC<Pick<EditorSession, 'bodyEditorRef'>> = ({ bodyEditorRef }) => (
    <FormProvider {...useEditorForm(EMPTY_EDITOR_VALUES)}>
        <EditorSessionContext value={createEditorSession({ bodyEditorRef })}>
            <EditorTitleField />
        </EditorSessionContext>
    </FormProvider>
)

test('Enter 는 본문으로 옮기고 글자 조합을 끝내는 Enter 는 옮기지 않는다', () => {
    const focus = mock(() => undefined)
    render(<Sample bodyEditorRef={{ current: { focus, insertBlock: () => undefined } }} />)
    const title = screen.getByRole('textbox', { name: '제목' })

    fireEvent.keyDown(title, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(title, { key: 'Enter', keyCode: COMPOSITION_KEY_CODE })
    expect(focus).not.toHaveBeenCalled()

    fireEvent.keyDown(title, { key: 'Enter' })
    expect(focus).toHaveBeenCalledTimes(1)
})
