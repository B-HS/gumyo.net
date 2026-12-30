import { TableView } from '@tiptap/extension-table'
import { createRoot, type Root } from 'react-dom/client'
import { SCROLLBAR_SPACE_CLASS } from '@shared/ui/scrollbar-space.constant'
import { Scrollbar } from '@shared/ui/scrollbar.client'

/** A table of a body that scrolls sideways when it is wider than the text. Its scrollbar lies beside the part that scrolls. */
export class TableFrame extends TableView {
    private readonly root: Root

    constructor(...options: ConstructorParameters<typeof TableView>) {
        super(...options)
        const scroller = this.dom
        const bar = document.createElement('div')
        bar.contentEditable = 'false'
        this.dom = document.createElement('div')
        this.dom.className = `relative ${SCROLLBAR_SPACE_CLASS}`
        this.dom.append(scroller, bar)
        this.root = createRoot(bar)
        this.root.render(<Scrollbar targetRef={{ current: scroller }} orientation='horizontal' />)
    }

    destroy() {
        queueMicrotask(() => this.root.unmount())
    }
}
