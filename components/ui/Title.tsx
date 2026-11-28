import { StyleProp, Text, TextStyle } from 'react-native'

interface TitleProps {
	text: string
	extraStyles?: StyleProp<TextStyle>
}

export default function Title({ text, extraStyles }: TitleProps) {
	return (
		<Text
			className="px-md text-center text-headline-small font-medium text-on-background"
			style={[{ fontFamily: 'Inter_500Medium' }, extraStyles]}
		>
			{text}
		</Text>
	)
}
