import { View, Text } from 'react-native'

import { t } from '@/i18n'

interface CredentialChangeHeaderProps {
	title: string
	description: string
	currentValue?: string
	currentLabel?: string
}

export function CredentialChangeHeader({
	title,
	description,
	currentValue,
	currentLabel = t('common.current'),
}: CredentialChangeHeaderProps) {
	return (
		<View className="gap-1">
			<Text className="text-headline-small font-medium text-on-background">
				{title}
			</Text>
			<Text className="text-body-medium text-on-surface-variant">
				{description}
			</Text>
			{currentValue && (
				<Text className="mt-1 text-body-medium text-outline">
					{currentLabel}: {currentValue}
				</Text>
			)}
		</View>
	)
}
