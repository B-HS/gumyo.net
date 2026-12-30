/** Carries the mark that the hub gave with the account on screen. The hub refuses a change when somebody else is signed in by now. */
export const HUB_VIEWER_HEADER = 'X-Hub-Viewer'
/** Refused, because somebody else has signed in since the page was drawn. */
export const VIEWER_CHANGED_ERROR_CODE = 'VIEWER_CHANGED'
/** Refused, because the last visit to GitHub or Google was too long ago for this change. */
export const SESSION_NOT_FRESH_ERROR_CODE = 'SESSION_NOT_FRESH'
