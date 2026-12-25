import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { FormProvider } from 'react-hook-form'
import type { EditorSession } from '@features/blog/editor/editor.type'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { EMPTY_EDITOR_VALUES } from '@features/blog/editor/empty-editor-values.constant'
import { useEditorForm } from '@features/blog/editor/use-editor-form'
import { createEditorSession } from '@tests/support/create-editor-session'
import { EditorPreview } from '@widgets/blog/editor/editor-preview.client'

type PreviewProps = { values?: Partial<EditorFormValues>; session?: Partial<EditorSession> }

const IMAGE_URL = 'https://example.com/blog/new.png'

const Preview: FC<PreviewProps> = ({ values, session }) => (
    <FormProvider {...useEditorForm({ ...EMPTY_EDITOR_VALUES, ...values })}>
        <EditorSessionContext value={createEditorSession(session)}>
            <EditorPreview />
        </EditorSessionContext>
    </FormProvider>
)

test('빈 글은 자리 제목과 빈 안내를 보인다', () => {
    render(<Preview />)

    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('제목을 입력하세요')
    expect(screen.getByText('본문이 비어 있습니다')).toBeDefined()
})

test('본문과 고른 분류, 태그를 링크 없이 그린다', () => {
    render(
        <Preview
            values={{ title: ' 제목 ', description: '## 소제목', categoryId: 2, tagIds: [3] }}
            session={{ categoryOptions: [{ categoryId: 2, category: '개발', postCount: 1 }], tagOptions: [{ tagId: 3, tag: 'bun', postCount: 1 }] }}
        />,
    )

    expect(screen.getByRole('heading', { name: '제목' })).toBeDefined()
    expect(screen.getByRole('heading', { name: /소제목/ })).toBeDefined()
    expect(screen.getByText('개발').closest('a')).toBeNull()
    expect(screen.getByRole('list', { name: '태그' }).querySelector('a')).toBeNull()
})

test('편집하다 올린 그림도 목록에 있는 크기로 그린다', () => {
    const image = { id: 'a', r2Key: 'blog/new.png', url: IMAGE_URL, mimeType: 'image/png', sizeBytes: 1, width: 40, height: 20, createdAt: '' }
    render(<Preview values={{ description: `![그림](${IMAGE_URL})` }} session={{ images: [image] }} />)

    const { width, height } = screen.getByRole<HTMLImageElement>('img', { name: '그림' })
    expect([width, height]).toEqual([40, 20])
})

test('고른 예약 시각을 글의 날짜로 보인다', () => {
    const { container } = render(
        <Preview values={{ description: '본문' }} session={{ schedule: { mode: 'schedule', date: '2026-12-30', time: '10:00' } }} />,
    )

    expect(container.querySelector('time')?.dateTime).toBe('2026-12-30T10:00:00+09:00')
    expect(screen.queryByText('초안')).toBeNull()
})
