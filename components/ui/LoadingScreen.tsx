import { ActivityIndicator, Text, View } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export interface LoadingScreenProps {
	label?: string
}

export default function LoadingScreen({
	label = t('common.loading'),
}: LoadingScreenProps) {
	const { colors } = useMaterialTheme()
	return (
		<View className="flex-1 items-center justify-center gap-3">
			<ActivityIndicator size="large" color={colors.primary} />
			<Text className="text-body-large text-on-surface-variant">{label}</Text>
		</View>
	)
}
