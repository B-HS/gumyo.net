const DRIVE_NAME_MAX_LENGTH = 255
const PARENT_DIRECTORY_NAME = '..'

export type DriveNameIssue = 'invalid' | 'too-long'

/** What the server has against the name of a folder or a file. An empty name cannot be submitted in the first place. */
export const getDriveNameIssue = (name: string): DriveNameIssue | null => {
    if (name === PARENT_DIRECTORY_NAME) return 'invalid'
    return [...name].length > DRIVE_NAME_MAX_LENGTH ? 'too-long' : null
}
