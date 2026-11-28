import { Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export default function HydroHint({ text }: { text: string }) {
	const { semantic } = useMaterialTheme()

	return (
		<View className="flex-row items-start gap-2 px-2">
			<MaterialIcons
				name="info-outline"
				size={16}
				color={semantic.textMuted}
				style={{ marginTop: 2 }}
			/>
			<Text
				className="flex-1 text-body-small"
				style={{ color: semantic.textMuted }}
			>
				{text}
			</Text>
		</View>
	)
}
