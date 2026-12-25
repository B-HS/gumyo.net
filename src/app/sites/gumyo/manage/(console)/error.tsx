'use client'

import type { FC } from 'react'
import { ConsoleError } from '@features/gumyo/console-error/console-error'

const ManageErrorPage: FC<{ error: unknown; retry: () => void }> = ({ retry }) => <ConsoleError retry={retry} />

export default ManageErrorPage
