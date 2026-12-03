import { useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as DocumentPicker from 'expo-document-picker'

import Card from '@/components/layout/Card'
import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import LoadingScreen from '@/components/ui/LoadingScreen'
import { Picker } from '@/components/ui/Picker'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { createPushFn } from '@/mutations/ota'
import { firmwareUploadFn } from '@/mutations/storage'
import { adminUsersQueryFn } from '@/queries/adminUsers'
import { pushesQueryFn, releasesQueryFn, skusQueryFn } from '@/queries/ota'
import { profileQueryFn } from '@/queries/profile'
import { FileUploadPayload } from '@/types/storage'
import { showToast } from '@/utils/toast'

export default function AdminOtaScreen() {
	const { semantic } = useMaterialTheme()
	const queryClient = useQueryClient()

	const { data: profile } = useQuery({
		queryKey: tanstackKeys.PROFILE,
		queryFn: profileQueryFn,
	})
	const isAdmin = Boolean(profile?.roles.includes('ADMIN'))

	const [sku, setSku] = useState<string | null>(null)
	const [file, setFile] = useState<FileUploadPayload | null>(null)
	const [version, setVersion] = useState('')
	const [releaseId, setReleaseId] = useState<number | null>(null)
	const [targetType, setTargetType] = useState<'SKU' | 'USER'>('SKU')
	const [userFilter, setUserFilter] = useState('')
	const [userId, setUserId] = useState<string | null>(null)
	const [force, setForce] = useState(false)

	const skus = useQuery({
		queryKey: tanstackKeys.OTA_SKUS,
		queryFn: skusQueryFn,
		enabled: isAdmin,
	})
	const selectedSku = sku ?? skus.data?.[0]?.code ?? null

	const releases = useQuery({
		queryKey: tanstackKeys.OTA_RELEASES(selectedSku ?? 'all'),
		queryFn: () => releasesQueryFn(selectedSku ?? undefined),
		enabled: isAdmin && Boolean(selectedSku),
	})
	const pushes = useQuery({
		queryKey: tanstackKeys.OTA_PUSHES,
		queryFn: pushesQueryFn,
		enabled: isAdmin,
		refetchInterval: 10_000,
	})
	const users = useQuery({
		queryKey: tanstackKeys.ADMIN_USERS,
		queryFn: adminUsersQueryFn,
		enabled: isAdmin,
	})

	const upload = useMutation({
		mutationFn: (payload: FileUploadPayload) =>
			firmwareUploadFn(payload, selectedSku as string, version),
		onSuccess: async () => {
			showToast({ title: t('ui.firmwareUploadSuccess'), preset: 'done' })
			setFile(null)
			setVersion('')
			await queryClient.invalidateQueries({
				queryKey: tanstackKeys.OTA_RELEASES(selectedSku ?? 'all'),
			})
		},
		onError: (error: Error) =>
			showToast({ title: error.message, preset: 'error' }),
	})

	const push = useMutation({
		mutationFn: () =>
			createPushFn({
				releaseId: releaseId as number,
				targetType,
				userId: targetType === 'USER' ? (userId ?? undefined) : undefined,
				force,
			}),
		onSuccess: async () => {
			showToast({ title: t('firmware.pushCreated'), preset: 'done' })
			await queryClient.invalidateQueries({
				queryKey: tanstackKeys.OTA_PUSHES,
			})
		},
		onError: (error: Error) =>
			showToast({ title: error.message, preset: 'error' }),
	})

	if (profile === undefined) {
		return <LoadingScreen label={t('firmware.loading')} />
	}

	if (!isAdmin) {
		return (
			<View className="flex-1 items-center justify-center p-6">
				<Text
					className="text-body-medium"
					style={{ color: semantic.textMuted }}
				>
					{t('firmware.adminOnly')}
				</Text>
			</View>
		)
	}

	const filteredUsers = (users.data ?? []).filter((user) => {
		const needle = userFilter.trim().toLowerCase()
		if (!needle) return true
		return (
			user.email.toLowerCase().includes(needle) ||
			user.username.toLowerCase().includes(needle)
		)
	})

	const releaseOptions = (releases.data ?? []).map((release) => ({
		label: release.version,
		value: release.id,
	}))

	const selectedUser =
		(users.data ?? []).find((user) => user.id === userId) ?? null
	const visibleUsers = userFilter.trim() ? filteredUsers.slice(0, 6) : []
	const userById = (id?: string | null) =>
		(users.data ?? []).find((user) => user.id === id) ?? null

	return (
		<KeyboardAwareScrollView extraStyles={{ justifyContent: 'flex-start' }}>
			<View>
				<SectionTitle text={t('firmware.uploadRelease')} />
				<Card padded={false}>
					<View className="gap-4 p-4">
						<Picker
							label={t('firmware.sku')}
							modifier={['full', 'tall', 'outlined']}
							selectedValue={selectedSku}
							options={(skus.data ?? []).map((item) => ({
								label: item.displayName || item.code,
								value: item.code,
							}))}
							onValueChange={(value) => {
								setSku(value as string)
								setReleaseId(null)
							}}
						/>
						<Button
							label={file?.name ?? t('ui.firmwareSelectTitle')}
							variant="secondary"
							icon="folder-open-outline"
							onPress={async () => {
								const result = await DocumentPicker.getDocumentAsync({
									type: [
										'application/octet-stream',
										'application/x-binary',
										'*/*',
									],
									copyToCacheDirectory: true,
									multiple: false,
								})
								if (result.canceled || !result.assets[0]) return
								const asset = result.assets[0]
								setFile({
									uri: asset.uri,
									name: asset.name,
									type: 'application/octet-stream',
								})
							}}
						/>
						<Input
							label={t('firmware.versionLabel')}
							value={version}
							onChangeText={setVersion}
							autoCapitalize="none"
						/>
						<Button
							label={t('firmware.upload')}
							icon="upload"
							onPress={() => file && upload.mutate(file)}
							disabled={!file || !version.trim() || !selectedSku}
							loading={upload.isPending}
						/>
					</View>
				</Card>
			</View>

			{releaseOptions.length > 0 ? (
				<View>
					<SectionTitle text={t('firmware.push')} />
					<Card padded={false}>
						<View className="gap-4 p-4">
							<Picker
								label={t('firmware.releases')}
								modifier={['full', 'tall', 'outlined']}
								selectedValue={releaseId}
								options={releaseOptions}
								onValueChange={(value) => setReleaseId(value as number)}
							/>
							<Picker
								modifier={['full', 'tall', 'outlined']}
								selectedValue={targetType}
								options={[
									{ label: t('firmware.targetSku'), value: 'SKU' },
									{ label: t('firmware.targetUser'), value: 'USER' },
								]}
								onValueChange={(value) => {
									setTargetType(value as 'SKU' | 'USER')
									setUserId(null)
								}}
							/>
							{targetType === 'USER' ? (
								<>
									<Input
										label={t('firmware.userSearch')}
										value={userFilter}
										onChangeText={(text) => {
											setUserFilter(text)
											setUserId(null)
										}}
									/>
									{selectedUser ? (
										<View
											className="flex-row items-center justify-between rounded-xl px-3 py-2"
											style={{ borderColor: semantic.outline, borderWidth: 1 }}
										>
											<View className="flex-1">
												<Text className="text-body-medium text-on-background">
													{selectedUser.username}
												</Text>
												<Text className="text-label-small text-on-surface-variant">
													{selectedUser.email}
												</Text>
											</View>
											<MaterialCommunityIcons
												name="check-circle"
												size={20}
												color={semantic.online}
											/>
										</View>
									) : null}
									{!selectedUser && userFilter.trim() ? (
										<View className="gap-1">
											{visibleUsers.map((user) => (
												<Pressable
													key={user.id}
													onPress={() => setUserId(user.id)}
												>
													<View
														className="rounded-xl px-3 py-2"
														style={{ backgroundColor: semantic.surfaceSunken }}
													>
														<Text className="text-body-medium text-on-background">
															{user.username}
														</Text>
														<Text className="text-label-small text-on-surface-variant">
															{user.email}
														</Text>
													</View>
												</Pressable>
											))}
											{visibleUsers.length === 0 ? (
												<Text className="text-label-small text-on-surface-variant">
													{t('firmware.noUsers')}
												</Text>
											) : null}
										</View>
									) : null}
								</>
							) : null}
							<View className="flex-row items-center justify-between">
								<Text className="text-body-medium text-on-background">
									{t('firmware.force')}
								</Text>
								<Switch value={force} onValueChange={setForce} />
							</View>
							<Button
								label={t('firmware.push')}
								icon="send"
								onPress={() => push.mutate()}
								disabled={
									releaseId == null || (targetType === 'USER' && !userId)
								}
								loading={push.isPending}
							/>
						</View>
					</Card>
				</View>
			) : null}

			{(pushes.data?.length ?? 0) > 0 ? (
				<View>
					<SectionTitle text={t('firmware.history')} />
					<View className="gap-4">
						{(pushes.data ?? []).map((item) => {
							const user = userById(item.targetUserId)
							const target =
								item.targetType === 'SKU'
									? `${t('firmware.targetSku')} · ${item.sku ?? ''}`
									: user
										? `${user.username} · ${user.email}`
										: t('firmware.targetUser')
							const stats = [
								{ key: 'pending', label: t('firmware.pendingLabel'), value: item.pending },
								{ key: 'downloading', label: t('firmware.downloadingLabel'), value: item.downloading },
								{ key: 'applied', label: t('firmware.appliedLabel'), value: item.applied },
								{ key: 'failed', label: t('firmware.failedLabel'), value: item.failed },
								{ key: 'skipped', label: t('firmware.skippedLabel'), value: item.skipped },
							]
							return (
								<Card key={item.id} padded={false}>
									<View className="gap-3 p-4">
										<View className="gap-1">
											<Text className="text-title-small text-on-background">
												{item.version ?? '—'}
											</Text>
											<Text className="text-body-small text-on-surface-variant">
												{target}
											</Text>
											<Text className="text-label-small text-on-surface-variant">
												{new Date(item.createdAt).toLocaleString()}
											</Text>
										</View>
										<View className="flex-row flex-wrap gap-2">
											{stats.map((stat) => (
												<View
													key={stat.key}
													className="w-[30%] rounded-xl px-3 py-2"
													style={{ backgroundColor: semantic.surfaceSunken }}
												>
													<Text className="text-title-medium text-on-background">
														{stat.value}
													</Text>
													<Text className="text-label-small text-on-surface-variant">
														{stat.label}
													</Text>
												</View>
											))}
										</View>
									</View>
								</Card>
							)
						})}
					</View>
				</View>
			) : null}
		</KeyboardAwareScrollView>
	)
}
