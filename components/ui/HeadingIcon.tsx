import { View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

export interface HeadingIconProps {
	icon:
		| keyof typeof MaterialCommunityIcons.glyphMap
		| keyof typeof MaterialIcons.glyphMap
	statusColor: string
	statusBg: string
	iconSize?: number
	rounded?: boolean
}

export default function HeadingIcon({
	icon,
	statusColor,
	statusBg,
	iconSize,
	rounded = false,
}: HeadingIconProps) {
	const size = iconSize ?? 22
	const padding =
		statusBg === 'transparent' ? 0 : iconSize && iconSize > 22 ? 12 : 8

	return (
		<View
			className="items-center justify-center"
			style={{
				padding,
				borderRadius: rounded ? 9999 : 12,
				backgroundColor: statusBg,
			}}
		>
			{(() => {
				const iconName = icon.includes('/') ? icon.split('/')[1] : icon

				if (icon in MaterialCommunityIcons.glyphMap) {
					return (
						<MaterialCommunityIcons
							name={iconName as any}
							size={size}
							color={statusColor}
						/>
					)
				} else {
					return (
						<MaterialIcons
							name={iconName as any}
							size={size}
							color={statusColor}
						/>
					)
				}
			})()}
		</View>
	)
}
