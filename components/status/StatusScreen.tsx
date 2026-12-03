import { RefreshControl, ScrollView, Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import Button from '@/components/ui/Button'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { spacing } from '@/theme'

import Subtitle from '../ui/Subtitle'
import Title from '../ui/Title'

export interface StatusScreenProps {
	title: string
	subtitle?: string
	hint?: string
	variant?: 'network-error' | 'missing-data'
	customContent?: React.ReactNode
	onButtonPress?: () => void
	/** Optional; when omitted the screen has no pull-to-refresh. */
	onRefresh?: () => void
	isRefreshing?: boolean
	buttonIcon?: React.ReactNode
	buttonLabel?: string
	/** Overrides the default status glyph; use a domain icon for domain empty states. */
	icon?: keyof typeof MaterialCommunityIcons.glyphMap
}

export default function StatusScreen({
	title,
	subtitle,
	hint,
	variant = 'network-error',
	customContent,
	onButtonPress,
	onRefresh,
	isRefreshing,
	buttonIcon,
	buttonLabel,
	icon,
}: StatusScreenProps) {
	const { colors, semantic } = useMaterialTheme()

	return (
		<ScrollView
			contentContainerStyle={{
				flex: 1,
				paddingHorizontal: spacing.xxxl,
				paddingBottom: spacing.xxxl,
				justifyContent: 'center',
				alignItems: 'center',
				gap: spacing.lg,
			}}
			refreshControl={
				onRefresh ? (
					<RefreshControl
						refreshing={isRefreshing ?? false}
						onRefresh={onRefresh}
						progressBackgroundColor={colors.background}
					/>
				) : undefined
			}
		>
			{icon || variant === 'network-error' || variant === 'missing-data' ? (
				<MaterialCommunityIcons
					name={
						icon ??
						(variant === 'network-error' ? 'server-off' : 'database-off')
					}
					size={36}
					color={semantic.textMuted}
				/>
			) : null}
			<View
				style={{
					alignItems: 'center',
					gap: spacing.xxl,
				}}
			>
				<View style={{ alignItems: 'center', gap: spacing.md }}>
					<Title text={title} />
					{subtitle && <Subtitle text={subtitle} />}

					{!customContent && hint && (
						<Text className="mb-3 text-center text-body-medium font-normal text-on-surface-variant">
							{hint}
						</Text>
					)}
					{!hint && !subtitle && customContent}
				</View>

				{onButtonPress && buttonLabel ? (
					<Button
						icon={buttonIcon}
						label={buttonLabel}
						onPress={onButtonPress}
					/>
				) : onRefresh ? (
					<Button
						label={t('common.retry')}
						loading={isRefreshing}
						onPress={onRefresh}
					/>
				) : null}
			</View>
		</ScrollView>
	)
}
