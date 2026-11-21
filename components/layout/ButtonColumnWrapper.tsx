import { View } from 'react-native'

export default function ButtonColumnWrapper({
	children,
}: {
	children: React.ReactNode
}) {
	return <View className="items-center justify-center gap-4">{children}</View>
}
