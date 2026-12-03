import { t } from '@/i18n'
import { Station, StationType } from '@/types/area'

export const STATION_TYPE_LABEL: Record<StationType, string> = {
	Solenoid: t('stations.solenoid'),
	FertilizerPump: t('stations.fertilizerPump'),
	CaudalSensor: t('stations.caudalSensor'),
	HumiditySensor: t('stations.humiditySensor'),
	Unknown: t('stations.unknown'),
}

/** Role is fixed by the SKU and is the behavioral contract. */
export const isRelayStation = (station: Pick<Station, 'role'>): boolean =>
	station.role === 'relay'

export const isSensorStation = (station: Pick<Station, 'role'>): boolean =>
	station.role === 'sensor'

export const groupStations = (stations: Station[]) => ({
	relays: stations.filter(isRelayStation),
	sensors: stations.filter(isSensorStation),
	solenoids: stations.filter(
		(station) => isRelayStation(station) && station.type === 'Solenoid',
	),
	fertilizers: stations.filter(
		(station) => isRelayStation(station) && station.type === 'FertilizerPump',
	),
	unclassified: stations.filter((station) => station.role === 'unknown'),
})

export enum AreaMenuOptionValue {
	Info = 'info',
	Firmware = 'firmware',
	Edit = 'edit',
	Unlink = 'unlink',
	Reboot = 'reboot',
	Connectivity = 'connectivity',
	OTAUpdate = 'OTA-update',
	Logs = 'logs',
}

export const getAreaMenuOptions = (
	isOnline: boolean,
	isAdmin: boolean,
): AreaMenuOptionValue[] => {
	const options: AreaMenuOptionValue[] = [
		AreaMenuOptionValue.Info,
		AreaMenuOptionValue.Firmware,
		AreaMenuOptionValue.Edit,
	]

	if (isOnline) {
		options.push(AreaMenuOptionValue.Connectivity)
	}

	options.push(AreaMenuOptionValue.Unlink)

	if (isOnline) {
		options.push(AreaMenuOptionValue.Reboot)
		// Raw device logs are developer material; keep them for admins only.
		if (isAdmin) options.push(AreaMenuOptionValue.Logs)
	}

	return options
}

/**
 * Options shown in the header dropdown of the Areas tab screen.
 */
export const getAreasScreenHeaderOptions = (): AreaMenuOptionValue[] => [
	AreaMenuOptionValue.OTAUpdate,
]
