import { Text } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { RecentActivityEvent } from '@/types/card'
import { formatRelativeFromEpochStr } from '@/utils/formatRelativeTime'

import Card from '../layout/Card'
import CardItem from '../ui/CardItem'

export interface RecentActivityCardProps {
	events: RecentActivityEvent[]
}

export default function RecentActivityCard({
	events,
}: RecentActivityCardProps) {
	const { semantic } = useMaterialTheme()

	const getStatusColors = (status: RecentActivityEvent['status']) => {
		switch (status) {
			case 'success':
				return { color: semantic.online, bg: semantic.onlineBg }
			case 'warning':
				return { color: semantic.warning, bg: semantic.warningBg }
			case 'fault':
				return { color: semantic.fault, bg: semantic.faultBg }
			default:
				return {
					color: semantic.accent,
					bg: semantic.accentTint,
				}
		}
	}

	return (
		<Card flexDirection="column" elevation={0} padded={false} overflow="hidden">
			{events.map((event) => {
				const { color, bg } = getStatusColors(event.status)
				return (
					<CardItem
						key={event.id}
						title={event.title}
						subtitle={event.description}
						icon={event.icon}
						statusColor={color}
						statusBg={bg}
						rightElement={
							<Text className="text-label-medium font-medium text-outline">
								{formatRelativeFromEpochStr(event.time)}
							</Text>
						}
					/>
				)
			})}
		</Card>
	)
}
