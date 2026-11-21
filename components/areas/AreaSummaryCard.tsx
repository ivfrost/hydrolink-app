import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { formatRelativeFromEpochStr } from '@/utils/formatRelativeTime'

import Card from '../layout/Card'
import Subtext from '../ui/Subtext'

export interface AreaSummaryCardProps {
	solenoidCount: number
	fertilizerCount: number
	sensorCount: number
	unclassifiedCount: number
	lastUpdatedStr: string
}

export default function AreaSummaryCard({
	solenoidCount,
	fertilizerCount,
	sensorCount,
	unclassifiedCount,
	lastUpdatedStr,
}: AreaSummaryCardProps) {
	const { colors } = useMaterialTheme()

	const stats: {
		label: string
		value: number
		icon: keyof typeof MaterialCommunityIcons.glyphMap
		color: string
		bg: string
	}[] = [
		{
			label: t('common.total'),
			value: solenoidCount + fertilizerCount + sensorCount + unclassifiedCount,
			icon: 'chart-box',
			color: colors.primary,
			bg: colors.primaryContainer,
		},
		{
			label: t('common.solenoids'),
			value: solenoidCount,
			icon: 'valve',
			color: colors.primary,
			bg: colors.primaryContainer,
		},
		{
			label: t('common.fertilizers'),
			value: fertilizerCount,
			icon: 'sprout',
			color: colors.primary,
			bg: colors.primaryContainer,
		},
		{
			label: t('common.sensors'),
			value: sensorCount,
			icon: 'thermometer-lines',
			color: colors.primary,
			bg: colors.primaryContainer,
		},
		{
			label: t('common.unknown'),
			value: unclassifiedCount,
			icon: 'help-circle',
			color: colors.primary,
			bg: colors.primaryContainer,
		},
	]

	return (
		<>
			<Card flexDirection="column" elevation={0}>
				<View className="w-full flex-row flex-wrap justify-start gap-5 p-4">
					{stats.map((stat) => (
						<View
							key={stat.label}
							className="flex-row items-center gap-2 py-1"
							style={{ flexBasis: '45%' }}
						>
							<View
								className="h-8 w-8 items-center justify-center rounded-md3-md"
								style={{ backgroundColor: stat.bg }}
							>
								<MaterialCommunityIcons
									name={stat.icon}
									size={18}
									color={stat.color}
								/>
							</View>
							<View className="flex-row items-center gap-1">
								<Text className="text-body-large font-medium text-on-background">
									{stat.value}
								</Text>
								<Text className="text-body-medium text-outline">
									{stat.label}
								</Text>
							</View>
						</View>
					))}
				</View>
			</Card>
			<Subtext
				text={`Last updated ${formatRelativeFromEpochStr(lastUpdatedStr)}`}
			/>
		</>
	)
}
