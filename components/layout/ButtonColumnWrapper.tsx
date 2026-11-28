import { View } from 'react-native'

export default function ButtonColumnWrapper({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<View className="self-stretch items-center justify-center gap-3">
			{children}
		</View>
	)
}
