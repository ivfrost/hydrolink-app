import { Text } from 'react-native'

import { LinearGradient } from 'expo-linear-gradient'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

function getGreeting() {
	const hour = new Date().getHours()
	if (hour < 12) return t('dashboard.goodMorning')
	if (hour < 19) return t('dashboard.goodAfternoon')
	return t('dashboard.goodEvening')
}

export interface DashboardHeaderProps {
	name?: string
}

export default function DashboardHeader({ name }: DashboardHeaderProps) {
	const { semantic } = useMaterialTheme()

	return (
		<LinearGradient
			colors={[semantic.gradientStart, semantic.gradientEnd]}
			start={{ x: 0, y: 0 }}
			end={{ x: 1, y: 1 }}
			style={{ paddingHorizontal: 16, paddingVertical: 24 }}
		>
			<Text
				className="text-title-medium font-medium text-on-background"
				numberOfLines={1}
				ellipsizeMode="tail"
			>
				{getGreeting()}
				{name ? `, ${name}` : ''}
			</Text>
			<Text className="mt-1 text-body-medium text-on-surface-variant">
				{t('dashboard.areasDoingToday')}
			</Text>
		</LinearGradient>
	)
}
