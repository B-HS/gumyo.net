'use client'

import { createContext } from 'react'

/** Whether somebody looks at a published page, who may have no account. Nothing asks the hub who they are. */
export const VisitorContext = createContext(false)
