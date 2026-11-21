import { StyleProp, Text, TextStyle } from 'react-native'

export default function SectionTitle({
	text,
	style,
}: {
	text: string
	style?: StyleProp<TextStyle>
}) {
	return (
		<Text
			className="mb-4 ml-1 text-label-large font-medium text-on-surface-variant"
			style={style}
		>
			{text}
		</Text>
	)
}
