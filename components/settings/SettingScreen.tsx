import { RefreshControl, View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

import Card from '../layout/Card'
import ScrollView from '../layout/ScrollView'
import { UserCard } from '../profile/UserCard'
import SectionTitle from '../ui/SectionTitle'
import SimpleCardItem from '../ui/SimpleRowCard'

interface SettingRow {
	label: string
	icon: keyof typeof MaterialIcons.glyphMap
	onPress?: () => void
	requiresServer?: boolean
}

export interface SettingSection {
	title: string
	rows: SettingRow[]
}

export interface SettingScreenProps {
	profile: any
	sections: SettingSection[]
	isOffline: boolean
	hasServerError: boolean
	isRefreshing: boolean
	onRefresh: () => void
}

export default function SettingScreen({
	profile,
	sections,
	isOffline,
	hasServerError,
	isRefreshing,
	onRefresh,
}: SettingScreenProps) {
	const router = useRouter()
	const { colors } = useMaterialTheme()
	const serverUnavailable = isOffline || hasServerError

	return (
		<ScrollView
			tabScreen
			refreshControl={
				<RefreshControl
					refreshing={isRefreshing}
					onRefresh={onRefresh}
					tintColor={colors.primary}
					colors={[colors.primary]}
				/>
			}
		>
			<UserCard
				name={profile.fullName}
				email={profile.email}
				imageUrl={profile.imageUrl}
				avatarSize={62}
				unavailable={serverUnavailable}
				onPress={
					!serverUnavailable
						? () => router.push('/settings/profile')
						: undefined
				}
			/>

			{!!sections &&
				sections.map((section) => (
					<View key={section.title}>
						<SectionTitle text={section.title} />
						<Card elevation={0} padded={false} overflow="hidden">
							{section.rows.map((row) => {
								const disabled = row.requiresServer && serverUnavailable

								return (
									<SimpleCardItem
										key={row.label}
										label={row.label}
										icon={row.icon}
										onPress={row.onPress}
										disabled={disabled}
										modifiers={row.label === 'Logout' ? ['fault'] : undefined}
										compact
									/>
								)
							})}
						</Card>
					</View>
				))}
		</ScrollView>
	)
}
