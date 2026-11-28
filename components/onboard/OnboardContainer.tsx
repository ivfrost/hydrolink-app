import { SafeAreaView } from 'react-native-safe-area-context'

import { LinearGradient } from 'expo-linear-gradient'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export default function OnboardContainer({
	children,
}: {
	children: React.ReactNode
}) {
	const { semantic } = useMaterialTheme()

	return (
		<LinearGradient
			colors={[semantic.gradientStart, semantic.gradientEnd]}
			style={{ flex: 1 }}
		>
			<SafeAreaView className="flex-1 items-center justify-evenly px-5">
				{children}
			</SafeAreaView>
		</LinearGradient>
	)
}
