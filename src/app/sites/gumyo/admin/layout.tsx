import type { Metadata } from 'next'
import type { FC, PropsWithChildren } from 'react'

export const metadata: Metadata = { robots: { index: false, follow: false } }

const AdminLayout: FC<PropsWithChildren> = ({ children }) => children

export default AdminLayout
