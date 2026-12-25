import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { EmptyState } from '@shared/ui/empty-state'
import { FileDropOverlay } from '@shared/ui/file-drop-overlay'

const hasIcon = (props: Partial<ComponentProps<typeof EmptyState>>) =>
    render(<EmptyState title='아직 댓글이 없습니다' icon={<svg />} {...props} />).container.querySelector('svg') !== null

describe('EmptyState', () => {
    test('그림은 본문 전체와 파일을 놓는 자리에만 그린다', () => {
        expect([hasIcon({}), hasIcon({ size: 'section' }), hasIcon({ size: 'inline' }), hasIcon({ size: 'section', hasReticle: true })]).toEqual([
            true,
            false,
            false,
            true,
        ])
    })
})

describe('FileDropOverlay', () => {
    test('끄는 동안만 덮는다', () => {
        const { queryByText, rerender } = render(<FileDropOverlay isDragging={false} title='파일을 놓아 올리기' />)
        expect(queryByText('파일을 놓아 올리기')).toBeNull()

        rerender(<FileDropOverlay isDragging title='파일을 놓아 올리기' />)
        expect(queryByText('파일을 놓아 올리기')).not.toBeNull()
    })
})
