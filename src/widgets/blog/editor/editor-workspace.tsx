import type { FC } from 'react'
import { EditorBackupAlert } from '@features/blog/editor/editor-backup-alert.client'
import { EditorBodyField } from '@features/blog/editor/editor-body-field.client'
import { EditorConflictAlert } from '@features/blog/editor/editor-conflict-alert.client'
import { EDITOR_LAYOUT_CLASS } from '@features/blog/editor/editor-layout-class.constant'
import { EditorPanes } from '@features/blog/editor/editor-panes.client'
import { EditorSaveAlert } from '@features/blog/editor/editor-save-alert.client'
import { EditorStaleAlert } from '@features/blog/editor/editor-stale-alert.client'
import { EditorTitleField } from '@features/blog/editor/editor-title-field.client'
import { EditorUnconfirmedCreateAlert } from '@features/blog/editor/editor-unconfirmed-create-alert.client'
import { EditorBottomBar } from '@widgets/blog/editor/editor-bottom-bar.client'
import { EditorInspector } from '@widgets/blog/editor/editor-inspector'
import { EditorLeaveGuard } from '@widgets/blog/editor/editor-leave-guard.client'
import { EditorPageBar } from '@widgets/blog/editor/editor-page-bar.client'
import { EditorPreview } from '@widgets/blog/editor/editor-preview.client'
import { EditorProvider, type EditorProviderProps } from '@widgets/blog/editor/editor-provider.client'

type EditorWorkspaceProps = Omit<EditorProviderProps, 'children'>

export const EditorWorkspace: FC<EditorWorkspaceProps> = (providerProps) => (
    <EditorProvider {...providerProps}>
        <EditorLeaveGuard />
        <div data-slot='editor' className={EDITOR_LAYOUT_CLASS.SHELL}>
            <EditorPageBar />
            <EditorConflictAlert />
            <EditorUnconfirmedCreateAlert />
            <EditorSaveAlert />
            <EditorStaleAlert />
            <EditorBackupAlert />
            <EditorPanes
                write={
                    <>
                        <div className='shrink-0 border-b border-border bg-card p-3.5'>
                            <EditorTitleField />
                        </div>
                        <EditorBodyField />
                    </>
                }
                preview={<EditorPreview />}
                settings={<EditorInspector />}
            />
            <EditorBottomBar />
        </div>
    </EditorProvider>
)
