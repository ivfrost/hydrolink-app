import { View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

interface CardIconProps {
	icon: React.ComponentProps<typeof MaterialIcons>['name']
	iconSize?: number
	color?: string
	backgroundColor?: string
}

export default function CardIcon({
	icon,
	iconSize = 20,
	color,
	backgroundColor,
}: CardIconProps) {
	const { colors } = useMaterialTheme()

	return (
		<View
			className="h-8 w-8 items-center justify-center rounded-md3-lg"
			style={{ backgroundColor: backgroundColor ?? colors.surface }}
		>
			<MaterialIcons
				name={icon}
				size={iconSize}
				color={color ?? colors.primary}
			/>
		</View>
	)
}
