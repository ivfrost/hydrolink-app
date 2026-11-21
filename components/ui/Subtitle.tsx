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
			className="px-1 text-body-large text-on-surface-variant"
			style={{ textAlign }}
		>
			{children ?? text}
		</Text>
	)
}
