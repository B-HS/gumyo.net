import type { ReactNode } from 'react'

/** Something that can be done with a memo or a folder, as a row of a menu or a cell behind a swipe. */
export type MemoAction = { key: string; label: string; icon: ReactNode; isDestructive?: boolean; onSelect: () => void }
