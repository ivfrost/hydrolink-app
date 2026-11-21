import { Text } from 'react-native'

export default function Subtext({ text }: { text: string }) {
	return <Text className="ml-1 mt-2 text-body-small text-outline">{text}</Text>
}
