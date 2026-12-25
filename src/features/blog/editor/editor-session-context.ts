import { createContext } from 'react'
import type { EditorSession } from '@features/blog/editor/editor.type'

export const EditorSessionContext = createContext<EditorSession | null>(null)
