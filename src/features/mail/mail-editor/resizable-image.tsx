'use client'

import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useEffect, useRef, useState, type FC, type MouseEvent as ReactMouseEvent } from 'react'

type ImageAttributes = { src?: string; alt?: string | null; width?: number | null; height?: number | null }

const DEFAULT_WIDTH_PX = 300
const MIN_WIDTH_PX = 50

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        resizableImage: {
            setImage: (options: { src: string; alt?: string; width?: number; height?: number }) => ReturnType
        }
    }
}

const ResizableImageView: FC<NodeViewProps> = ({ node, updateAttributes, selected }) => {
    const imageRef = useRef<HTMLImageElement>(null)
    const startXRef = useRef(0)
    const startWidthRef = useRef(0)
    const inlineDirectionRef = useRef(1)
    const [isResizing, setIsResizing] = useState(false)

    const { src, alt, width, height }: ImageAttributes = node.attrs

    const handleMouseDown = (event: ReactMouseEvent<HTMLSpanElement>) => {
        event.preventDefault()
        event.stopPropagation()
        setIsResizing(true)
        startXRef.current = event.clientX
        startWidthRef.current = imageRef.current?.offsetWidth ?? width ?? DEFAULT_WIDTH_PX
        inlineDirectionRef.current = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    }

    useEffect(() => {
        if (!isResizing) return

        const handleMouseMove = (event: MouseEvent) => {
            const diff = (event.clientX - startXRef.current) * inlineDirectionRef.current
            const newWidth = Math.max(MIN_WIDTH_PX, startWidthRef.current + diff)
            updateAttributes({ width: Math.round(newWidth), height: null })
        }

        const handleMouseUp = () => {
            setIsResizing(false)
        }

        document.addEventListener('mousemove', handleMouseMove)
        document.addEventListener('mouseup', handleMouseUp)
        return () => {
            document.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseup', handleMouseUp)
        }
    }, [isResizing, updateAttributes])

    return (
        <NodeViewWrapper as='span' className='inline-block relative' style={{ width: width ? `${width}px` : undefined }}>
            <img
                ref={imageRef}
                src={src}
                alt={alt ?? ''}
                width={width ?? undefined}
                height={height ?? undefined}
                draggable={false}
                style={{
                    display: 'block',
                    maxWidth: '100%',
                    height: 'auto',
                    outline: selected ? '1px solid var(--sp-ring)' : undefined,
                }}
            />
            {selected && (
                <span
                    aria-hidden='true'
                    onMouseDown={handleMouseDown}
                    className='absolute -inset-e-1 -bottom-1 size-2.5 cursor-nwse-resize rounded-[var(--sp-radius-control)] border border-background bg-primary rtl:cursor-nesw-resize'
                />
            )}
        </NodeViewWrapper>
    )
}

export const ResizableImage = Node.create({
    name: 'image',
    group: 'inline',
    inline: true,
    draggable: true,

    addAttributes() {
        return {
            src: { default: null },
            alt: { default: null },
            width: { default: null },
            height: { default: null },
        }
    },

    parseHTML() {
        return [{ tag: 'img[src]' }]
    },

    renderHTML({ HTMLAttributes }) {
        const attrs: Record<string, string> = {}
        if (HTMLAttributes.src) attrs.src = HTMLAttributes.src
        if (HTMLAttributes.alt) attrs.alt = HTMLAttributes.alt

        const styles: string[] = ['max-width: 100%', 'height: auto']
        if (HTMLAttributes.width) {
            attrs.width = String(HTMLAttributes.width)
            styles.push(`width: ${HTMLAttributes.width}px`)
        }
        if (HTMLAttributes.height) {
            attrs.height = String(HTMLAttributes.height)
        }
        attrs.style = styles.join('; ')

        return ['img', mergeAttributes(attrs)]
    },

    addNodeView() {
        return ReactNodeViewRenderer(ResizableImageView)
    },

    addCommands() {
        return {
            setImage:
                (options) =>
                ({ commands }) =>
                    commands.insertContent({ type: this.name, attrs: options }),
        }
    },
})
