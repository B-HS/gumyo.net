import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { Selection } from '@tiptap/pm/state'
import type { Mappable } from '@tiptap/pm/transform'

const hasBlocksBetween = ($anchor: ResolvedPos, $head: ResolvedPos) =>
    $anchor.pos !== $head.pos && $anchor.sameParent($head) && !$anchor.parent.inlineContent

const resolveRange = (doc: Node, anchor: number, head: number): Selection => {
    const [$anchor, $head] = [doc.resolve(anchor), doc.resolve(head)]
    return hasBlocksBetween($anchor, $head) ? new BlockRange($anchor, $head) : Selection.near($head)
}

/** Whole blocks that stand below each other. Both ends lie between blocks of the same parent. */
export class BlockRange extends Selection {
    readonly type = 'blockRange'

    constructor($anchor: ResolvedPos, $head: ResolvedPos) {
        super($anchor, $head)
        this.visible = false
    }

    map(doc: Node, mapping: Mappable) {
        return resolveRange(doc, mapping.map(this.anchor), mapping.map(this.head))
    }

    eq(other: Selection) {
        return other instanceof BlockRange && other.anchor === this.anchor && other.head === this.head
    }

    toJSON() {
        return { type: this.type, anchor: this.anchor, head: this.head }
    }

    getBookmark() {
        return createBookmark(this.anchor, this.head)
    }
}

const createBookmark = (anchor: number, head: number) => ({
    map: (mapping: Mappable) => createBookmark(mapping.map(anchor), mapping.map(head)),
    resolve: (doc: Node) => resolveRange(doc, anchor, head),
})
