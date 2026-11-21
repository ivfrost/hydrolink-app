import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

interface CircleMediaProps {
	size?: number
	onPress?: () => void
	ringColor?: string
	children: React.ReactNode
}

export function CircleMedia({
	size = 64,
	onPress,
	ringColor,
	children,
}: CircleMediaProps) {
	const { colors, mode } = useMaterialTheme()
	const [pressed, setPressed] = useState(false)

	const ringSize = size + 8
	const ringCol = ringColor || colors.primary
	const innerBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	const content = (
		<View
			className="items-center justify-center"
			style={{
				width: ringSize,
				height: ringSize,
				borderRadius: ringSize / 2,
				borderWidth: 2,
				borderColor: ringCol,
				elevation: 4,
			}}
		>
			<View
				className="overflow-hidden"
				style={{
					width: size,
					height: size,
					borderRadius: size / 2,
					backgroundColor: innerBackground,
				}}
			>
				{children}
			</View>
		</View>
	)

	if (!onPress) return content

	return (
		<Pressable
			onPress={onPress}
			onPressIn={() => setPressed(true)}
			onPressOut={() => setPressed(false)}
			style={{
				opacity: pressed ? 0.85 : 1,
				transform: [{ scale: pressed ? 0.96 : 1 }],
			}}
		>
			{content}
		</Pressable>
	)
}
