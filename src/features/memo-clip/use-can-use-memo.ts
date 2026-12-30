import { useViewer } from '@entities/auth/session.query'

/** Whether the viewer has the memo app, which is only open to administrators so far. The other sites leave out what leads to it otherwise. */
export const useCanUseMemo = () => useViewer().status === 'admin'
