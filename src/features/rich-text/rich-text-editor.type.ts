export type RichTextAction =
    | 'undo'
    | 'redo'
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strike'
    | 'headingLarge'
    | 'headingSmall'
    | 'bulletList'
    | 'orderedList'
    | 'blockquote'
    | 'codeBlock'
    | 'unlink'

export type RichTextUrlLabels = {
    trigger: string
    title: string
    description?: string
    field: string
    placeholder: string
    invalid: string
    cancel: string
    apply: string
}

export type RichTextImageAltLabels = { trigger: string; field: string; hint: string; cancel: string; apply: string }

export type RichTextStatusLabels = { status: string; characters: string; images: string }

export type RichTextEditorLabels = {
    toolbar: string
    loading: string
    uploading: string
    uploadDisabled: string
    image: string
    imageText: string
    status: RichTextStatusLabels
    actions: Record<RichTextAction, string>
    link: RichTextUrlLabels
    youtube?: RichTextUrlLabels
    imageAlt: RichTextImageAltLabels
}

export type RichTextImageUpload = {
    mimeTypes: readonly string[]
    isUploading: boolean
    /** Also checks the size, because a large photo may be made smaller first. Resolves to `null` after it told the user why there is no picture. */
    upload: (file: File) => Promise<string | null>
    onReject: (reason: 'type' | 'count') => void
}
