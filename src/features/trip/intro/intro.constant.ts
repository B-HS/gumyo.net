import { BookOpen, CalendarRange, ListChecks, Printer, RefreshCw, Users, type LucideIcon } from 'lucide-react'
import type { GlobeRouteInput } from '@features/trip/globe/globe-math'

export const INTRO_HERO_ROUTES = [
    { from: 'ICN', to: 'TPE' },
    { from: 'TPE', to: 'ICN' },
] as const satisfies readonly GlobeRouteInput[]

export const INTRO_FEATURES = [
    { id: 'itinerary', icon: CalendarRange },
    { id: 'booking', icon: ListChecks },
    { id: 'info', icon: BookOpen },
    { id: 'share', icon: Users },
    { id: 'sync', icon: RefreshCw },
    { id: 'print', icon: Printer },
] as const satisfies readonly { id: string; icon: LucideIcon }[]

export const INTRO_STEPS = [{ id: 'create' }, { id: 'fill' }, { id: 'check' }] as const satisfies readonly { id: string }[]

export const INTRO_SHOWCASE_ITEMS = [
    { id: 'depart', time: '08:20', isCompleted: true },
    { id: 'arrive', time: '09:15', isCompleted: true },
    { id: 'temple', time: '10:00', isCompleted: true },
    { id: 'lunch', time: '13:30', isCompleted: true },
    { id: 'return', time: '17:40', isCompleted: false },
] as const satisfies readonly { id: string; time: string; isCompleted: boolean }[]
