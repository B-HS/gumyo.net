import { createHubUrl } from '@shared/api/hub-url'

/**
 * Creates the address of the hub where the user connects a Gmail account.
 * @param returnPath - the screen to come back to. It is sent as a full address, because the hub would read a path as its own.
 */
export const createGmailConnectUrl = (returnPath: string, origin = window.location.origin) =>
    createHubUrl('/api/mail/accounts/connect/google', { redirect: new URL(returnPath, origin).href })
