import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
	ActivityIndicator,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from 'react-native'
import DraggableFlatList, {
	RenderItemParams,
	ScaleDecorator,
} from 'react-native-draggable-flatlist'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMachine } from '@xstate/react'
import * as Burnt from 'burnt'
import * as ImagePicker from 'expo-image-picker'
import { useLocalSearchParams } from 'expo-router'

import { EditableAreaInfoCard } from '@/components/areas/EditableAreaInfoCard'
import ScrollView from '@/components/layout/ScrollView'
import StatusScreen from '@/components/status/StatusScreen'
import AuthenticatedImage from '@/components/ui/AuthenticatedImage'
import Button from '@/components/ui/Button'
import { CircleMedia } from '@/components/ui/CircleMedia'
import HydroHint from '@/components/ui/HintContainer'
import ImageOptionsSheet from '@/components/ui/ImageOptionsSheet'
import Input from '@/components/ui/Input'
import LoadingScreen from '@/components/ui/LoadingScreen'
import SectionTitle from '@/components/ui/SectionTitle'
import { tanstackKeys } from '@/constants'
import { useMqtt } from '@/context/MqttContext'
import { useAreaSensors } from '@/hooks/useAreaSensors'
import { useAreaStations } from '@/hooks/useAreaStations'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { currentScreenMachine } from '@/machines/currentScreenMachine'
import { areaUpdateMutationFn } from '@/mutations/areas'
import { sensorUpdateMutationFn } from '@/mutations/sensors'
import { stationUpdateMutationFn } from '@/mutations/stations'
import { areaFileUploadFn } from '@/mutations/storage'
import { AppError } from '@/types/api'
import { AreaDbData, AreaUpdatePayload, Station } from '@/types/area'
import { FileUploadPayload, UploadAreaImageVariables } from '@/types/storage'
import resolveImageUrl from '@/utils/resolveImageUrl'
import { showToast } from '@/utils/toast'

export default function EditAreaScreen() {
	const { colors, semantic } = useMaterialTheme()
	const queryClient = useQueryClient()
	const { key } = useLocalSearchParams() as { key: string }
	const insets = useSafeAreaInsets()
	const initializedRef = useRef(false)
	const [localAreaImage, setLocalAreaImage] = useState({
		uri: '',
		name: '',
		type: '',
	})
	const [savingInfo, setSavingInfo] = useState(false)
	const [savingStations, setSavingStations] = useState(false)
	const [savingSensors, setSavingSensors] = useState(false)
	const [sensorDrafts, setSensorDrafts] = useState<Record<number, string>>({})
	const sensorsSeeded = useRef(false)
	const [imageRemoved, setImageRemoved] = useState(false)
	const imageSheetRef = useRef<BottomSheetMethods>(null)
	const [reorderEnabled, setReorderEnabled] = useState(false)

	// Baseline of the last saved area info fields, used to detect changes.
	const [savedAreaValues, setSavedAreaValues] = useState({
		friendlyName: '',
		locationLabel: '',
		description: '',
	})

	// Local draft for editable station fields. Station type is fixed by the
	// manufacturer and is never part of this draft.
	const [areaFormState, setAreaFormState] = useState({
		friendlyName: '',
		locationLabel: '',
		locationCoordinates: '',
		description: '',
		imageUrl: '',
		stations: [
			{
				id: 0,
				name: '',
				description: '',
				imageUrl: '',
			},
		],
	})

	// Mutation for uploading area image to the API
	const { mutateAsync: uploadAreaImageAsync, isPending: isUploadingImage } =
		useMutation({
			mutationKey: [tanstackKeys.FILE_UPLOAD, key],
			mutationFn: ({ payload, areaId }: UploadAreaImageVariables) =>
				areaFileUploadFn(payload, areaId),
			onError: (error: AppError) => {
				showToast({
					title:
						error.code === 'DEVICE_NOT_FOUND'
							? t('areas.areaNotFound')
							: error.code === 'UNKNOWN_ERROR'
								? t('ui.imageUploadFailed')
								: error.message,
					preset: 'error',
				})
			},
			onSuccess: (data) => {
				// The upload returns an object key; keep a displayable URL in the
				// form so the preview works before the area list refetches.
				const imageUrl = resolveImageUrl(data.fileUrl) ?? data.fileUrl
				setAreaFormState((prev) => ({ ...prev, imageUrl }))
			},
		})

	// State machine for managing screen states
	const [currentScreenState, send] = useMachine(
		currentScreenMachine.provide({
			actions: {
				// Sync area state from store to local state when the machine enters
				// the "ready" state
				syncAreaState: ({ context }) => {
					if (!context.areas) return
					const area = context.areas.find((a) => a.key === key)
					if (area) {
						setAreaFormState((prev) => ({
							...prev,
							friendlyName: area.friendlyName || '',
							locationLabel: area.locationLabel || '',
							locationCoordinates: area.locationCoordinates || '',
							description: area.description || '',
							imageUrl: area.imageUrl || '',
						}))
						setSavedAreaValues({
							friendlyName: area.friendlyName || '',
							locationLabel: area.locationLabel || '',
							description: area.description || '',
						})
					}
				},
				// Reset area state to the last known values from the store when
				// discarding changes
				resetAreaState: ({ context }) => {
					if (!context.areas) return
					const area = context.areas.find((a) => a.key === key)
					if (area) {
						setAreaFormState((prev) => ({
							...prev,
							friendlyName: area.friendlyName || '',
							locationLabel: area.locationLabel || '',
							locationCoordinates: area.locationCoordinates || '',
							description: area.description || '',
							imageUrl: area.imageUrl || '',
						}))
					} else {
						// fallback: clear the form
						setAreaFormState((prev) => ({
							...prev,
							friendlyName: '',
							location: '',
							description: '',
							imageUrl: '',
						}))
					}
				},
			},
		}),
		// Provide the queryClient and mqtt context to the state machine
		{
			input: { queryClient, mqtt: useMqtt() },
		},
	)

	// State machine derived area state
	const { areas: dbAreas } = currentScreenState.context
	const dbArea = useMemo(
		() => dbAreas?.find((a) => a.key === key),
		[dbAreas, key],
	)

	// Live relay state merged with the API station labels
	const { allStations, isAreaOnline, sortStations, stationsLoaded } =
		useAreaStations(key)
	const sensors = useAreaSensors(key)

	const { mutateAsync: saveStationAsync } = useMutation({
		mutationKey: [tanstackKeys.STATIONS(key)],
		mutationFn: stationUpdateMutationFn,
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: tanstackKeys.STATIONS(key) }),
	})

	// Handler for reordering stations
	const handleStationReorder = (stationIds: number[]) => {
		sortStations(key, stationIds)
	}

	// Fills station draft state from the merged list: API labels plus live
	// state. Used both for the initial one-time load and for resetting drafts
	// on discard.
	const resetStationDrafts = useCallback(() => {
		if (!dbArea) return
		setAreaFormState((prev) => ({
			...prev,
			stations: allStations.map((station) => ({
				id: station.id,
				name:
					station.name ||
					t('stations.stationFallback').replace(
						'{value}',
						String(station.id + 1),
					),
				description: station.description || '',
				imageUrl: station.imageUrl || '',
			})),
		}))
	}, [dbArea, allStations])

	// Fills area draft state from API data. Used only for initial load
	// (machine handles discard)
	const loadAreaDrafts = useCallback(() => {
		if (!dbArea) return
		setAreaFormState((prev) => ({
			...prev,
			friendlyName: dbArea.friendlyName || '',
			locationLabel: dbArea.locationLabel || '',
			locationCoordinates: dbArea.locationCoordinates || '',
			description: dbArea.description || '',
			imageUrl: dbArea.imageUrl || '',
		}))
	}, [dbArea])

	// Seed station drafts once on load. Waits for the API labels so a late
	// fetch does not look like an in-progress rename. Guarded so live MQTT
	// updates afterward don't overwrite in-progress edits.
	useEffect(() => {
		if (initializedRef.current) return
		if (!dbArea || !stationsLoaded) return
		initializedRef.current = true
		queueMicrotask(() => {
			resetStationDrafts()
			loadAreaDrafts()
		})
	}, [dbArea, stationsLoaded, resetStationDrafts, loadAreaDrafts])

	// Handler for updating station data in local state when the user edits a field
	const handleStationDataChange = useCallback(
		(
			field: 'name' | 'description' | 'imageUrl',
			stationId: number,
			newValue: string,
		) => {
			setAreaFormState((prev) => ({
				...prev,
				stations: prev.stations.map((station) =>
					station.id === stationId
						? { ...station, [field]: newValue }
						: station,
				),
			}))
		},
		[],
	)

	const changedStations = useMemo(
		() =>
			allStations.filter((station) => {
				const draft = areaFormState.stations.find((s) => s.id === station.id)
				if (!draft) return false
				const savedName = station.name || `Station ${station.id + 1}`
				return draft.name !== savedName
			}),
		[allStations, areaFormState.stations],
	)

	const handleSaveStations = async () => {
		if (changedStations.length === 0) return
		setSavingStations(true)
		try {
			for (const station of changedStations) {
				const draft = areaFormState.stations.find((s) => s.id === station.id)
				if (!draft) continue
				await saveStationAsync({
					areaKey: key,
					stationIdx: station.id,
					name: draft.name,
					description: draft.description,
					imageUrl: draft.imageUrl || null,
				})
			}
			showToast({ title: t('ui.stationsUpdated'), preset: 'done' })
		} catch (err) {
			showToast({
				title:
					err instanceof AppError && err.code === 'DEVICE_NOT_FOUND'
						? t('areas.areaNotFound')
						: err instanceof AppError
							? err.message
							: t('ui.saveFailed'),
				preset: 'error',
			})
		} finally {
			setSavingStations(false)
		}
	}

	// Seed sensor name drafts once, when the list first arrives.
	useEffect(() => {
		if (sensorsSeeded.current || sensors.length === 0) return
		sensorsSeeded.current = true
		const drafts: Record<number, string> = {}
		for (const sensor of sensors) {
			drafts[sensor.nodeId] = sensor.name ?? ''
		}
		setSensorDrafts(drafts)
	}, [sensors])

	const changedSensors = sensors.filter(
		(sensor) => (sensorDrafts[sensor.nodeId] ?? '') !== (sensor.name ?? ''),
	)

	const handleSaveSensors = async () => {
		if (changedSensors.length === 0) return
		setSavingSensors(true)
		try {
			for (const sensor of changedSensors) {
				await sensorUpdateMutationFn({
					areaKey: key,
					nodeId: sensor.nodeId,
					name: sensorDrafts[sensor.nodeId] || null,
				})
			}
			queryClient.invalidateQueries({
				queryKey: tanstackKeys.SENSORS(key),
			})
			showToast({ title: t('stations.sensorsUpdated'), preset: 'done' })
		} catch (err) {
			showToast({
				title: err instanceof AppError ? err.message : t('ui.saveFailed'),
				preset: 'error',
			})
		} finally {
			setSavingSensors(false)
		}
	}

	const infoChanged =
		areaFormState.friendlyName !== savedAreaValues.friendlyName ||
		areaFormState.locationLabel !== savedAreaValues.locationLabel ||
		areaFormState.description !== savedAreaValues.description

	const handleSaveInfo = async () => {
		if (!dbArea || !infoChanged) return
		setSavingInfo(true)
		try {
			await areaUpdateMutationFn({
				key: dbArea.key,
				friendlyName: areaFormState.friendlyName,
				locationLabel: areaFormState.locationLabel,
				description: areaFormState.description,
			} as Partial<AreaUpdatePayload>)
			setSavedAreaValues({
				friendlyName: areaFormState.friendlyName,
				locationLabel: areaFormState.locationLabel,
				description: areaFormState.description,
			})
			queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
			showToast({ title: t('ui.stationsUpdated'), preset: 'done' })
		} catch (err: any) {
			showToast({
				title:
					err instanceof AppError && err.code === 'DEVICE_NOT_FOUND'
						? t('areas.areaNotFound')
						: err?.message || t('ui.saveFailed'),
				preset: 'error',
			})
		} finally {
			setSavingInfo(false)
		}
	}

	// Handle add/edit area image press. Opens the image picker and updates local draft state.
	const handleChooseImage = async () => {
		try {
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: 'images',
				allowsEditing: true,
				aspect: [16, 9],
				quality: 0.8,
			})

			if (!result.canceled && result.assets.length > 0) {
				if (result.assets.length > 1) {
					Burnt.alert({
						title: t('ui.multipleImagesTitle'),
						message: t('ui.multipleImagesBody'),
					})
					return
				}

				const asset = result.assets[0]
				const imageUri = asset.uri

				// Derive valid filename and complete MIME type for React Native FormData
				const filename =
					asset.fileName || imageUri.split('/').pop() || 'area_image.jpg'
				const mimeType = asset.mimeType || 'image/jpeg'

				setImageRemoved(false)
				setLocalAreaImage({
					uri: imageUri,
					name: filename,
					type: mimeType,
				})

				setAreaFormState((prev) => ({
					...prev,
					imageUrl: imageUri,
				}))

				// Upload + persist immediately — image changes are saved on selection.
				if (dbArea?.id) {
					const uploadResult = await uploadAreaImageAsync({
						payload: {
							uri: imageUri,
							name: filename,
							type: mimeType,
						} as FileUploadPayload,
						areaId: dbArea.id,
					})
					// Persist a displayable URL (the upload only returns an object key),
					// matching how profile images are saved, and inject it into the
					// areas cache so the new image appears without waiting for a refetch.
					const imageUrl =
						resolveImageUrl(uploadResult.fileUrl) ?? uploadResult.fileUrl
					await areaUpdateMutationFn({
						key: dbArea.key,
						imageUrl,
					} as Partial<AreaUpdatePayload>)
					queryClient.setQueryData(
						tanstackKeys.AREAS,
						(old: AreaDbData[] | undefined) =>
							old?.map((area) =>
								area.key === dbArea.key ? { ...area, imageUrl } : area,
							),
					)
					queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
					setAreaFormState((prev) => ({ ...prev, imageUrl }))
				}
			} else {
				Burnt.alert({
					title: t('ui.imageCanceledTitle'),
					message: t('ui.imageCanceledBody'),
				})
			}
		} catch (error) {
			console.error('Error picking image:', error)
			Burnt.alert({
				title: t('ui.imagePickErrorTitle'),
				message: t('ui.imagePickErrorBody'),
			})
		}
	}

	// Handle remove area image press. Clears local draft state and persists the removal.
	const handleRemoveImage = async () => {
		setLocalAreaImage({ uri: '', name: '', type: '' })
		setImageRemoved(true)
		setAreaFormState((prev) => ({ ...prev, imageUrl: '' }))
		queryClient.setQueryData(tanstackKeys.AREAS, (old: any) =>
			Array.isArray(old)
				? old.map((area) =>
						area.key === dbArea?.key ? { ...area, imageUrl: '' } : area,
					)
				: old,
		)
		try {
			await areaUpdateMutationFn({
				key: dbArea?.key || '',
				imageUrl: '',
			} as Partial<AreaUpdatePayload>)
			queryClient.invalidateQueries({ queryKey: tanstackKeys.AREAS })
			showToast({ title: t('ui.imageRemoved'), preset: 'done' })
		} catch (err: any) {
			showToast({
				title:
					err instanceof AppError && err.code === 'DEVICE_NOT_FOUND'
						? t('areas.areaNotFound')
						: err?.message || t('ui.imageRemoveFailed'),
				preset: 'error',
			})
		}
	}

	const displayUri = resolveImageUrl(
		localAreaImage.uri ||
			(imageRemoved ? '' : areaFormState.imageUrl || dbArea?.imageUrl),
	)

	// API specific editable data
	const renderApiEditableData = useCallback(() => {
		if (!dbArea) return null

		return (
			<View style={{ flex: 1 }}>
				<View className="flex-row items-center gap-3">
					<CircleMedia
						size={72}
						onPress={() =>
							displayUri ? imageSheetRef.current?.expand() : handleChooseImage()
						}
					>
						{displayUri ? (
							<AuthenticatedImage
								uri={displayUri}
								style={StyleSheet.absoluteFill}
								contentFit="cover"
								onError={(e) =>
									console.log('Failed to load image from URI:', displayUri, e)
								}
							/>
						) : (
							<View
								style={{
									width: 72,
									height: 72,
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<MaterialCommunityIcons
									name="map-marker-outline"
									size={28}
									color={semantic.textMuted}
								/>
							</View>
						)}
						{isUploadingImage && (
							<View
								className="items-center justify-center"
								style={[
									StyleSheet.absoluteFill,
									{ backgroundColor: semantic.surfaceRaised },
								]}
							>
								<ActivityIndicator color={colors.primary} />
							</View>
						)}
					</CircleMedia>
					<View style={{ flexShrink: 1 }}>
						<Text
							numberOfLines={1}
							className="text-headline-small font-medium text-on-background"
						>
							{areaFormState.friendlyName || t('ui.unnamedArea')}
						</Text>
						<Text
							numberOfLines={1}
							className="mt-1 text-body-medium text-on-surface-variant"
						>
							{areaFormState.locationLabel || t('areas.unknownLocation')}
						</Text>
					</View>
				</View>

				<ImageOptionsSheet
					sheetRef={imageSheetRef}
					hasImage={Boolean(displayUri)}
					onReplace={handleChooseImage}
					onRemove={handleRemoveImage}
				/>

				<View className="h-5" />
				<SectionTitle text={t('ui.editAreaTitle')} />
				<EditableAreaInfoCard
					friendlyName={areaFormState.friendlyName}
					locationLabel={areaFormState.locationLabel}
					locationCoordinates={areaFormState.locationCoordinates}
					description={areaFormState.description}
					onInfoChange={(field, newValue) => {
						setAreaFormState((prev) => ({ ...prev, [field]: newValue }))
					}}
				/>
				<Button
					label={t('common.save')}
					modifier={['full']}
					loading={savingInfo}
					disabled={!infoChanged}
					onPress={handleSaveInfo}
					extraStyles={{ marginTop: 16 }}
				/>
			</View>
		)
	}, [
		dbArea,
		areaFormState,
		infoChanged,
		savingInfo,
		handleChooseImage,
		handleRemoveImage,
		handleSaveInfo,
		isUploadingImage,
		displayUri,
		colors,
		semantic,
	])

	// Station render item for DraggableFlatList
	const renderStation = useCallback(
		({ item: station, drag, isActive }: RenderItemParams<Station>) => {
			if (!dbArea) return null

			const localStateMatch = areaFormState.stations.find(
				(s) => s.id === station.id,
			)
			const mergedStation = { ...station, ...localStateMatch }
			const stationLabel = t('stations.stationFallback').replace(
				'{value}',
				String(station.id + 1),
			)

			// Same layout as the sensors section: a small label and the name
			// input, without a per-station card.
			return (
				<ScaleDecorator>
					<View className="mb-4 gap-2">
						<View className="flex-row items-center gap-2">
							{reorderEnabled ? (
								<TouchableOpacity
									onLongPress={drag}
									disabled={isActive}
									hitSlop={12}
									accessibilityRole="button"
									accessibilityLabel={t('ui.reorder')}
								>
									<MaterialCommunityIcons
										name="drag-vertical"
										size={22}
										color={semantic.textMuted}
									/>
								</TouchableOpacity>
							) : null}
							<Text className="text-label-medium text-outline">
								{stationLabel}
							</Text>
						</View>
						<Input
							label={t('stations.name')}
							value={mergedStation.name ?? ''}
							onChangeText={(text) =>
								handleStationDataChange('name', station.id, text)
							}
						/>
					</View>
				</ScaleDecorator>
			)
		},
		[
			dbArea,
			handleStationDataChange,
			areaFormState.stations,
			reorderEnabled,
			semantic.textMuted,
		],
	)

	// Loading
	if (currentScreenState.matches('loading')) {
		return <LoadingScreen label={t('areas.loadingArea')} />
	}

	// Waiting on MQTT data, but DB data is available
	if (currentScreenState.matches('requestMqttData')) {
		if (!dbArea?.key) {
			return <LoadingScreen label={t('areas.loadingArea')} />
		}

		return (
			<ScrollView>
				<LoadingScreen label={t('areas.connectingMqtt')} />
			</ScrollView>
		)
	}

	// Saving
	if (currentScreenState.matches('saving')) {
		return <LoadingScreen label={t('areas.savingChanges')} />
	}

	// Failure
	if (currentScreenState.matches('failure')) {
		const error = currentScreenState.context.error
		const isRefreshing = currentScreenState.matches('loading')

		// On MQTT error, show API editable data as fallback if available
		if (error?.code === 'MQTT_ERROR') {
			return (
				<>
					<ScrollView>{renderApiEditableData()}</ScrollView>
				</>
			)
		}

		// Fallback for NETWORK_ERROR, DEVICE_FETCH_FAILED, UNKNOWN_ERROR, etc.
		const areaMissing = error?.code === 'DEVICE_NOT_FOUND'
		return (
			<StatusScreen
				variant="network-error"
				title={
					areaMissing ? t('areas.areaNotFound') : t('areas.somethingWentWrong')
				}
				subtitle={
					areaMissing
						? t('areas.areaNotFoundBody')
						: (error?.message ?? t('ui.tryAgain'))
				}
				hint={t('ui.onlyLocal')}
				onRefresh={() => send({ type: 'RETRY' })}
				isRefreshing={isRefreshing}
			/>
		)
	}

	// Empty
	if (currentScreenState.matches('empty')) {
		return (
			<StatusScreen
				variant="missing-data"
				title={t('areas.noAreasFound')}
				subtitle={t('areas.tryAddingOne')}
				hint={t('ui.onlyLocal')}
				onRefresh={() => send({ type: 'RETRY' })}
				isRefreshing={false}
			/>
		)
	}

	// Ready
	if (currentScreenState.matches('ready')) {
		if (!dbArea?.key) {
			console.log('Area not found for key:', key)
			return (
				<StatusScreen
					variant="missing-data"
					title={t('areas.areaNotFound')}
					subtitle={t('areas.areaNotFoundBody')}
					hint={t('ui.onlyLocal')}
					onRefresh={() => send({ type: 'RETRY' })}
					isRefreshing={false}
				/>
			)
		}

		if (!isAreaOnline) {
			return (
				<>
					<ScrollView>{renderApiEditableData()}</ScrollView>
				</>
			)
		}

		// Normal area UI
		return (
			<>
				<View className="my-2 mx-3 flex-1 gap-2">
					<DraggableFlatList
						data={allStations}
						keyExtractor={(item) => item.id.toString()}
						renderItem={renderStation}
						contentInsetAdjustmentBehavior="automatic"
						ListHeaderComponent={
							<>
								{renderApiEditableData()}
								{sensors.length > 0 ? (
									<View className="mt-6 gap-3">
										<SectionTitle text={t('stations.sensorsSection')} />
										{sensors.map((sensor) => (
											<View key={`sensor-${sensor.nodeId}`} className="gap-2">
												<Text className="text-label-medium text-outline">
													{t('stations.sensorFallback').replace(
														'{value}',
														sensor.nodeId
															.toString(16)
															.toUpperCase()
															.padStart(4, '0'),
													)}
												</Text>
												<Input
													label={t('stations.name')}
													value={sensorDrafts[sensor.nodeId] ?? ''}
													onChangeText={(text) =>
														setSensorDrafts((prev) => ({
															...prev,
															[sensor.nodeId]: text,
														}))
													}
												/>
											</View>
										))}
										<Button
											label={t('common.save')}
											modifier={['full']}
											loading={savingSensors}
											disabled={changedSensors.length === 0}
											onPress={handleSaveSensors}
										/>
									</View>
								) : null}
								<View className="my-6" />
								<View className="flex-row items-center justify-between gap-3">
									<SectionTitle text={t('ui.editStationsTitle')} />
									<View style={{ transform: [{ translateY: -12 }] }}>
										<Button
											variant="tertiary"
											modifier={['small', 'outlined']}
											icon={reorderEnabled ? 'check' : 'swap-vertical'}
											label={reorderEnabled ? t('ui.done') : t('ui.reorder')}
											onPress={() => setReorderEnabled((enabled) => !enabled)}
										/>
									</View>
								</View>
							</>
						}
						ListFooterComponent={
							<View
								className="gap-6"
								style={{ paddingBottom: insets.bottom + 32 }}
							>
								<View className="mt-6 gap-4">
									<Button
										label={t('common.save')}
										modifier={['full']}
										loading={savingStations}
										disabled={changedStations.length === 0}
										onPress={handleSaveStations}
									/>
									{reorderEnabled && <HydroHint text={t('ui.holdDragHint')} />}
								</View>
							</View>
						}
						onDragEnd={
							reorderEnabled
								? ({ data }) => handleStationReorder(data.map((s) => s.id))
								: undefined
						}
						removeClippedSubviews={false}
						windowSize={5}
					/>
				</View>
			</>
		)
	}
}
