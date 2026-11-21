import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

import Card from '../layout/Card'

export type DashboardItemStatus =
	| 'online'
	| 'warning'
	| 'fault'
	| 'offline'
	| 'scheduled'

export interface DashboardItem {
	id: string
	title: string
	subtitle: string
	time: string
	status: DashboardItemStatus
	icon: keyof typeof MaterialCommunityIcons.glyphMap
}

export interface DashboardItemCardProps {
	items: DashboardItem[]
}

function formatRelativeTime(iso: string) {
	const replace = (template: string, values: Record<string, number>) =>
		template.replace(/\{(\w+)\}/g, (_, key: string) =>
			String(values[key] ?? `{${key}}`),
		)
	const diffMinutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)

	if (diffMinutes < 0) {
		const absMinutes = Math.abs(diffMinutes)
		if (absMinutes < 60)
			return replace(t('dashboard.inMinutes'), { value: absMinutes })
		const absHours = Math.floor(absMinutes / 60)
		return replace(t('dashboard.inHours'), {
			hours: absHours,
			minutes: absMinutes % 60,
		})
	}

	if (diffMinutes < 1) return t('dashboard.justNow')
	if (diffMinutes < 60)
		return replace(t('dashboard.minutesAgo'), { value: diffMinutes })
	const diffHours = Math.floor(diffMinutes / 60)
	if (diffHours < 24)
		return replace(t('dashboard.hoursAgo'), {
			hours: diffHours,
			minutes: diffMinutes % 60,
		})
	const diffDays = Math.floor(diffHours / 24)
	return replace(t('dashboard.daysAgo'), { value: diffDays })
}

export default function DashboardItemCard({ items }: DashboardItemCardProps) {
	const { semantic } = useMaterialTheme()

	const statusStyle = (status: DashboardItemStatus) => {
		switch (status) {
			case 'online':
				return { color: semantic.online, bg: semantic.onlineBg }
			case 'warning':
				return { color: semantic.warning, bg: semantic.warningBg }
			case 'fault':
				return { color: semantic.fault, bg: semantic.faultBg }
			case 'scheduled':
				return { color: semantic.scheduled, bg: semantic.scheduledBg }
			default:
				return {
					color: semantic.textMuted,
					bg: semantic.buttonSecondary,
				}
		}
	}

	return (
		<Card flexDirection="column" elevation={0} padded={false} overflow="hidden">
			{items.map((item) => {
				const { color, bg } = statusStyle(item.status)
				return (
					<View key={item.id} className="flex-row">
						<View className="flex-1 flex-row items-center gap-4">
							{/* Left-side status circle backdrop*/}
							<View
								className="h-8 w-8 items-center justify-center rounded-md3-lg"
								style={{ backgroundColor: bg }}
							>
								<MaterialCommunityIcons
									name={item.icon}
									size={20}
									color={color}
								/>
							</View>

							{/* Core descriptive text layout blocks */}
							<View className="flex-1 gap-1">
								<View className="flex-row items-center justify-between">
									<Text
										className="text-body-medium font-medium text-on-background"
										numberOfLines={1}
									>
										{item.title}
									</Text>

									<Text
										className="text-body-small font-medium"
										style={{ color }}
									>
										{formatRelativeTime(item.time)}
									</Text>
								</View>

								<Text
									className="text-body-small text-on-surface-variant"
									numberOfLines={1}
								>
									{item.subtitle}
								</Text>
							</View>
						</View>
					</View>
				)
			})}
		</Card>
	)
}
