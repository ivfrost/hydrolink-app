import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export interface BadgeProps {
	icon?: keyof typeof MaterialCommunityIcons.glyphMap
	iconSize?: number
	text: string
	color: string
	iconColor?: string
	borderColor?: string
	backgroundColor: string
}

export default function Badge({
	icon,
	iconSize = 16,
	text,
	color,
	iconColor,
	borderColor,
	backgroundColor,
}: BadgeProps) {
	const { colors } = useMaterialTheme()
	const border = borderColor ?? colors.outlineVariant

	return (
		<View
			className="h-8 flex-row items-center justify-center gap-2 rounded-md3-full border px-4"
			style={{
				backgroundColor,
				borderColor: border,
			}}
		>
			{icon && (
				<MaterialCommunityIcons
					name={icon}
					size={iconSize}
					color={iconColor ?? color}
				/>
			)}
			<View>
				<Text className="text-label-medium font-medium" style={{ color }}>
					{text}
				</Text>
			</View>
		</View>
	)
}
