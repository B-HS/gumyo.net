'use client'

import type { FC, PropsWithChildren } from 'react'
import { useIsSameViewer } from '@entities/rbms/auth/auth.query'

type AdminGateProps = PropsWithChildren<{ userId: string }>

/** Takes an administration screen away once its administrator is no longer the one who is signed in. */
export const AdminGate: FC<AdminGateProps> = ({ userId, children }) => (useIsSameViewer(userId) ? children : null)
