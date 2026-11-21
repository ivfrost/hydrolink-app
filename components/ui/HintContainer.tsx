import { Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

type HintVariant = 'info' | 'warning' | 'error' | 'success'

interface HydroHintProps {
	text: string
	variant?: HintVariant
}

export default function HydroHint({ text, variant = 'info' }: HydroHintProps) {
	const { semantic } = useMaterialTheme()

	const variantColor: Record<HintVariant, string> = {
		info: semantic.textMuted,
		warning: semantic.warning,
		error: semantic.fault,
		success: semantic.online,
	}

	const variantIcon: Record<HintVariant, keyof typeof MaterialIcons.glyphMap> =
		{
			info: 'info-outline',
			warning: 'warning-amber',
			error: 'error-outline',
			success: 'check-circle-outline',
		}

	const color = variantColor[variant]

	return (
		<View className="ml-1 mt-3 flex-row items-center gap-1">
			<MaterialIcons name={variantIcon[variant]} size={14} color={color} />
			<Text className="flex-1 text-label-medium font-medium" style={{ color }}>
				{text}
			</Text>
		</View>
	)
}
