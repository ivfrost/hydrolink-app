import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { AreaAction } from '@/types/card'
import {
	formatRelativeFromEpochStr,
	isRelativeTimeInFuture,
} from '@/utils/formatRelativeTime'

import Card from '../layout/Card'
import CardItem from '../ui/CardItem'

export interface ActiveStation {
	name: string
	time: string
}

export interface AreaItem {
	name: string
	areaKey?: string
	activeStation: ActiveStation
}
export interface AreaCardProps {
	areaData: AreaItem[]
	actions?: AreaAction[]
	onPress?: (areaKey: string) => void
}

export default function AreaCard({
	areaData,
	actions,
	onPress,
}: AreaCardProps) {
	const { semantic } = useMaterialTheme()

	return (
		<Card flexDirection="column" elevation={0} padded={false} overflow="hidden">
			{areaData.map((area: AreaItem, idx: number) => {
				const station = area.activeStation
				const areaKey = area.areaKey
				const incoming = isRelativeTimeInFuture(station.time)
				const accentColor = incoming ? semantic.warning : semantic.online
				const badgeBg = incoming ? semantic.warningBg : semantic.onlineBg

				const iconName: keyof typeof MaterialCommunityIcons.glyphMap = incoming
					? 'valve-closed'
					: 'valve'

				if (!station) return null

				return (
					<CardItem
						key={idx}
						compact
						title={station.name}
						subtitle={area.name}
						icon={iconName}
						statusColor={accentColor}
						statusBg={badgeBg}
						onPress={
							onPress && areaKey
								? () => onPress(areaKey)
								: actions && actions.length > 0
									? () => actions[0].onPress(idx)
									: undefined
						}
						rightElement={
							<View
								className="flex-row items-center gap-1 rounded-md3-full px-2 py-1"
								style={{ backgroundColor: badgeBg }}
							>
								{!incoming ? (
									<View
										style={{
											width: 5,
											height: 5,
											borderRadius: 2.5,
											backgroundColor: accentColor,
										}}
									/>
								) : (
									<MaterialCommunityIcons
										name="clock-outline"
										size={12}
										color={accentColor}
									/>
								)}
								<Text
									className="text-label-medium font-medium"
									style={{ color: semantic.textSecondary }}
								>
									{formatRelativeFromEpochStr(station.time)}
								</Text>
							</View>
						}
					/>
				)
			})}
		</Card>
	)
}
