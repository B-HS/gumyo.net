'use client'

import type { FC } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { CaldavProfileForm, type CaldavProfileFormProps } from '@features/caldav-profile-dialog/caldav-profile-form'

export type { CaldavProfileDialogLabels } from '@features/caldav-profile-dialog/caldav-profile-form'

export type CaldavProfileDialogProps = Omit<CaldavProfileFormProps, 'onDone'> & { open: boolean; onOpenChange: (open: boolean) => void }

/**
 * Downloads a CalDAV profile for iOS and macOS. The screen and the file both use the host of `caldavUrl`, so pass the address that devices should connect to.
 * Every opening starts from `defaultName` again.
 */
export const CaldavProfileDialog: FC<CaldavProfileDialogProps> = ({ open, onOpenChange, ...formProps }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent data-slot='caldav-profile-dialog' aria-describedby={undefined}>
            <DialogHeader>
                <DialogTitle>{formProps.labels.title}</DialogTitle>
            </DialogHeader>
            <CaldavProfileForm {...formProps} onDone={() => onOpenChange(false)} />
        </DialogContent>
    </Dialog>
)
