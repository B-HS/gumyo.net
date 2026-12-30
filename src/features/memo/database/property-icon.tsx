import {
    BadgeCheck,
    CirclePlay,
    AtSign,
    Calculator,
    Calendar,
    CheckSquare,
    CircleDot,
    Clock,
    Hash,
    Link2,
    ListChecks,
    MapPin,
    type LucideIcon,
    Paperclip,
    Phone,
    Search,
    Sigma,
    Tag,
    Text,
    Type,
    User,
    Waypoints,
} from 'lucide-react'
import type { FC } from 'react'
import type { PropertyType } from '@entities/memo/database/database.schema'

const PROPERTY_ICONS = {
    title: Type,
    text: Text,
    number: Hash,
    select: Tag,
    multi_select: ListChecks,
    status: CircleDot,
    date: Calendar,
    person: User,
    files: Paperclip,
    checkbox: CheckSquare,
    url: Link2,
    email: AtSign,
    phone: Phone,
    place: MapPin,
    relation: Waypoints,
    rollup: Search,
    formula: Sigma,
    unique_id: Calculator,
    created_time: Clock,
    created_by: User,
    edited_time: Clock,
    edited_by: User,
    button: CirclePlay,
    verification: BadgeCheck,
} as const satisfies Record<PropertyType, LucideIcon>

export const PropertyIcon: FC<{ type: PropertyType; className?: string }> = ({ type, className = 'size-3.5' }) => {
    const Icon = PROPERTY_ICONS[type]
    return <Icon aria-hidden='true' className={`block shrink-0 text-muted-foreground ${className}`} />
}
