'use client'

import { useState, type FC, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogTrigger } from '@sharpening/core/components/dialog'
import { AuthPanel } from '@widgets/iidx-rank/auth/auth-panel'

type AuthDialogProps = {
    children?: ReactNode
    open?: boolean
    onOpenChange?: (isOpen: boolean) => void
}

export const AuthDialog: FC<AuthDialogProps> = ({ children, open, onOpenChange }) => {
    const [internalOpen, setInternalOpen] = useState(false)

    const handleOpenChange = onOpenChange ?? setInternalOpen

    return (
        <Dialog open={open ?? internalOpen} onOpenChange={handleOpenChange}>
            {children ? <DialogTrigger asChild>{children}</DialogTrigger> : null}
            <DialogContent data-slot='auth-dialog'>
                <AuthPanel onSignedIn={() => handleOpenChange(false)} />
            </DialogContent>
        </Dialog>
    )
}
