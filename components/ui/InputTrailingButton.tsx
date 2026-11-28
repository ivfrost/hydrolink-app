import { Pressable } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

/** Eye and clear actions that sit inside a text field. */
export default function InputTrailingButton({
	icon,
	label,
	onPress,
}: {
	icon: keyof typeof MaterialCommunityIcons.glyphMap
	label: string
	onPress: () => void
}) {
	const { semantic } = useMaterialTheme()

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			hitSlop={6}
			onPress={onPress}
			style={{
				width: 36,
				height: 36,
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			<MaterialCommunityIcons
				name={icon}
				size={20}
				color={semantic.textSecondary}
			/>
		</Pressable>
	)
}
