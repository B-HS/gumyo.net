import 'server-only'
import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

export const getKeyboardEnv = createEnv('KEYBOARD_', { KICAD_CLI: z.string().min(1).optional() })

export const getSystemEnv = createEnv('', { PATH: z.string().optional() })
