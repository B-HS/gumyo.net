import { describe, it, expect } from 'bun:test'
import { render } from '@testing-library/react'
import { ResizablePanel, ResizablePanelGroup } from '@shared/mail/ui/resizable'
import { ResizableHandle } from '@shared/ui/resizable-handle'

describe('ResizableHandle', () => {
    it('굵은 막대 없이 1px 선만 그린다', () => {
        const { getByRole } = render(
            <ResizablePanelGroup id='test-panels' orientation='horizontal'>
                <ResizablePanel id='left'>Left</ResizablePanel>
                <ResizableHandle id='test-handle' />
                <ResizablePanel id='right'>Right</ResizablePanel>
            </ResizablePanelGroup>,
        )
        const handle = getByRole('separator')
        expect(handle.children.length).toBe(0)
        expect(handle.getAttribute('data-slot')).toBe('resizable-handle')
        expect(handle.className).toContain('w-px')
        expect(handle.className).toContain('after:-inset-x-1.5')
        expect(handle.className).not.toContain('translate')
    })

    it('세로 분할에서는 가로 1px 선이 되도록 방향별 클래스를 둔다', () => {
        const { getByRole } = render(
            <ResizablePanelGroup id='test-vertical-panels' orientation='vertical'>
                <ResizablePanel id='top'>Top</ResizablePanel>
                <ResizableHandle id='test-vertical-handle' />
                <ResizablePanel id='bottom'>Bottom</ResizablePanel>
            </ResizablePanelGroup>,
        )
        const handle = getByRole('separator')
        expect(handle.getAttribute('aria-orientation')).toBe('horizontal')
        expect(handle.className).toContain('aria-[orientation=horizontal]:h-px')
        expect(handle.className).toContain('aria-[orientation=horizontal]:after:-inset-y-1.5')
    })
})
