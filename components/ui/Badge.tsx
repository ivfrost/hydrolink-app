import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

export interface BadgeProps {
	icon?: keyof typeof MaterialCommunityIcons.glyphMap
	iconSize?: number
	text: string
	color: string
	borderColor?: string
	backgroundColor: string
}

export default function Badge({
	icon,
	iconSize = 11,
	text,
	color,
	borderColor,
	backgroundColor,
}: BadgeProps) {
	return (
		<View
			className="flex-row items-center justify-center gap-1 rounded-md3-full px-2 py-1"
			style={{
				backgroundColor,
				borderWidth: borderColor ? 1 : 0,
				borderColor: borderColor ?? 'transparent',
			}}
		>
			{icon && (
				<MaterialCommunityIcons name={icon} size={iconSize} color={color} />
			)}
			<View>
				<Text
					className="text-label-medium font-medium"
					style={{ color, paddingEnd: icon ? 4 : 0 }}
				>
					{text}
				</Text>
			</View>
		</View>
	)
}
