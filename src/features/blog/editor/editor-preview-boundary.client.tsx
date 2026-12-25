'use client'

import { TriangleAlert } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'

type EditorPreviewBoundaryProps = { resetKey: string; children: ReactNode }
type EditorPreviewBoundaryState = { hasError: boolean; renderedKey: string }

export class EditorPreviewBoundary extends Component<EditorPreviewBoundaryProps, EditorPreviewBoundaryState> {
    state: EditorPreviewBoundaryState = { hasError: false, renderedKey: this.props.resetKey }

    static getDerivedStateFromError() {
        return { hasError: true }
    }

    static getDerivedStateFromProps(props: EditorPreviewBoundaryProps, state: EditorPreviewBoundaryState) {
        if (props.resetKey === state.renderedKey) return null

        return { hasError: false, renderedKey: props.resetKey }
    }

    render() {
        if (!this.state.hasError) return this.props.children

        return (
            <ActionAlert
                variant='warning'
                icon={<TriangleAlert />}
                title='미리보기를 그리지 못했습니다'
                description='이미지 주소처럼 아직 끝나지 않은 문법이 있는지 확인해 주세요. 본문을 고치면 다시 그립니다.'
            />
        )
    }
}
