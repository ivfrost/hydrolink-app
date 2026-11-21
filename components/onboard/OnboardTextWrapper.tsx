import { View } from 'react-native'

export default function OnboardTextWrapper({
	children,
}: {
	children: React.ReactNode
}) {
	return <View className="items-center justify-center gap-3">{children}</View>
}
