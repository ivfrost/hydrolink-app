import { Text } from 'react-native'

export default function Subtitle({
	text,
	children,
	textAlign = 'center',
}: {
	text?: string
	textAlign?: 'left' | 'center' | 'right'
	children?: React.ReactNode
}) {
	return (
		<Text
			className="px-1 text-on-surface-variant"
			style={{
				textAlign,
				fontFamily: 'Inter_400Regular',
				fontSize: 15,
				lineHeight: 22,
			}}
		>
			{children ?? text}
		</Text>
	)
}
