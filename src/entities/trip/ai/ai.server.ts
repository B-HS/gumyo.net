import 'server-only'
import { z } from 'zod'
import { aiKeyStatusSchema } from '@entities/trip/ai/ai.validate'
import { readTripAsViewer } from '@shared/trip/server/hub'

/** Reads which providers the visitor has a key for, with the end of each key. */
export const readAiKeys = () => readTripAsViewer('/ai/keys', z.array(aiKeyStatusSchema))
