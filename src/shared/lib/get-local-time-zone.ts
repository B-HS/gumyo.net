/** The IANA name of the time zone of this device. Call it only where the browser runs. */
export const getLocalTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
