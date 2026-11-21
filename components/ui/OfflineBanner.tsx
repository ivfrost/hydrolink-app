import { Text, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

interface OfflineBannerProps {
	message: string
}

export default function OfflineBanner({ message }: OfflineBannerProps) {
	const { semantic } = useMaterialTheme()

	return (
		<View
			className="mb-3 flex-row items-center gap-1 rounded-md3-xs border px-3 py-2"
			style={{
				backgroundColor: semantic.warningBg,
				borderColor: semantic.warningBorder,
			}}
		>
			<MaterialIcons name="wifi-off" size={14} color={semantic.warning} />
			<Text
				className="text-label-medium font-medium"
				style={{ color: semantic.warning }}
			>
				{message}
			</Text>
		</View>
	)
}
