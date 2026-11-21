import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

export interface CompoundListItemProps {
	title: string
	subtitle: string
	icon: keyof typeof MaterialCommunityIcons.glyphMap
	statusColor: string
	statusBg: string
	onPress?: () => void
	renderRightElement?: () => React.ReactNode
	renderBottomElement?: () => React.ReactNode
}

export default function CompoundListItem({
	title,
	subtitle,
	icon,
	statusColor,
	statusBg,
	onPress,
	renderRightElement,
	renderBottomElement,
}: CompoundListItemProps) {
	const ContainerElement = onPress ? TouchableOpacity : View
	const containerProps = onPress ? { onPress, activeOpacity: 0.9 } : {}

	return (
		<ContainerElement {...containerProps}>
			<View className="flex-1 flex-row items-center gap-4">
				<View
					className="h-8 w-8 items-center justify-center rounded-md3-lg"
					style={{ backgroundColor: statusBg }}
				>
					<MaterialCommunityIcons name={icon} size={20} color={statusColor} />
				</View>

				<View className="flex-1 flex-row items-start justify-between">
					<View className="flex-1 gap-1">
						<Text
							className="text-body-medium font-medium text-on-background"
							numberOfLines={1}
						>
							{title}
						</Text>
						<Text
							className="text-body-small text-on-surface-variant"
							numberOfLines={1}
						>
							{subtitle}
						</Text>
					</View>

					{renderRightElement && (
						<View className="items-end justify-center">
							{renderRightElement()}
						</View>
					)}
				</View>
			</View>
			{renderBottomElement && (
				<View className="mt-2">{renderBottomElement()}</View>
			)}
		</ContainerElement>
	)
}
