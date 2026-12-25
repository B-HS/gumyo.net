import type { FC, ReactNode } from 'react'
import { PageFrame, type PageFrameProps } from '@features/app-shell/page-frame'

export type EditorLayoutProps = Omit<PageFrameProps, 'bottom'> & {
    properties?: ReactNode
    propertiesLabel?: string
    /** `SaveBar`. It stays outside the scroll area, so give it the `formId` of the form. Leave it out on a read-only screen. */
    saveBar?: ReactNode
}

/**
 * Editor screen: the fields, a 320px column with the properties from 1280px, and the save bar.
 */
export const EditorLayout: FC<EditorLayoutProps> = ({ properties, propertiesLabel = '속성', saveBar, children, ...frame }) => (
    <PageFrame {...frame} bottom={saveBar}>
        <div data-slot='editor-layout' className='flex min-w-0 grow flex-col xl:flex-row'>
            <div className='flex min-w-0 grow flex-col xl:flex-1'>{children}</div>
            {properties ? (
                <aside aria-label={propertiesLabel} className='flex min-w-0 shrink-0 flex-col *:last:border-b! xl:w-80 xl:border-s xl:border-border'>
                    {properties}
                </aside>
            ) : null}
        </div>
    </PageFrame>
)
