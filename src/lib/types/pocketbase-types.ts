/**
* This file was @generated using pocketbase-typegen
*/

import type PocketBase from 'pocketbase'
import type { RecordService } from 'pocketbase'

export const Collections = {
	Authorigins: "_authOrigins",
	Externalauths: "_externalAuths",
	Mfas: "_mfas",
	Otps: "_otps",
	Superusers: "_superusers",
	AclActions: "acl_actions",
	AclPermissions: "acl_permissions",
	AclResources: "acl_resources",
	AclRoles: "acl_roles",
	DemoCrud: "demo_crud",
	DemoRelationInputMultiple: "demo_relation_input_multiple",
	DemoRelationInputSingle: "demo_relation_input_single",
	SysNotification: "sys_notification",
	SysSettings: "sys_settings",
	SysUsers: "sys_users",
} as const
export type Collections = typeof Collections[keyof typeof Collections]

// Alias types for improved usability
export type IsoDateString = string
export type IsoAutoDateString = string & { readonly autodate: unique symbol }
export type RecordIdString = string
export type FileNameString = string & { readonly filename: unique symbol }
export type HTMLString = string

type ExpandType<T> = unknown extends T
	? T extends unknown
		? { expand?: unknown }
		: { expand: T }
	: { expand: T }

// System fields
export type BaseSystemFields<T = unknown> = {
	id: RecordIdString
	collectionId: string
	collectionName: Collections
} & ExpandType<T>

export type AuthSystemFields<T = unknown> = {
	email: string
	emailVisibility: boolean
	username: string
	verified: boolean
} & BaseSystemFields<T>

// Record types for each collection

export type AuthoriginsRecord = {
	collectionRef: string
	created: IsoAutoDateString
	fingerprint: string
	id: string
	recordRef: string
	updated: IsoAutoDateString
}

export type ExternalauthsRecord = {
	collectionRef: string
	created: IsoAutoDateString
	id: string
	provider: string
	providerId: string
	recordRef: string
	updated: IsoAutoDateString
}

export type MfasRecord = {
	collectionRef: string
	created: IsoAutoDateString
	id: string
	method: string
	recordRef: string
	updated: IsoAutoDateString
}

export type OtpsRecord = {
	collectionRef: string
	created: IsoAutoDateString
	id: string
	password: string
	recordRef: string
	sentTo?: string
	updated: IsoAutoDateString
}

export type SuperusersRecord = {
	created: IsoAutoDateString
	email: string
	emailVisibility?: boolean
	id: string
	password: string
	tokenKey: string
	updated: IsoAutoDateString
	verified?: boolean
}

export type AclActionsRecord = {
	created: IsoAutoDateString
	id: string
	key: string
	label: string
	search_label?: string
	sort?: number
	updated: IsoAutoDateString
}

export const AclPermissionsEffectOptions = {
	"allow": "allow",
	"deny": "deny",
} as const
export type AclPermissionsEffectOptions = typeof AclPermissionsEffectOptions[keyof typeof AclPermissionsEffectOptions]
export type AclPermissionsRecord = {
	action: RecordIdString
	created: IsoAutoDateString
	effect: AclPermissionsEffectOptions
	id: string
	label: string
	resource: RecordIdString
	role?: RecordIdString
	search_label?: string
	updated: IsoAutoDateString
	user?: RecordIdString
}

export const AclResourcesKindOptions = {
	"module": "module",
	"group": "group",
	"page": "page",
	"feature": "feature",
} as const
export type AclResourcesKindOptions = typeof AclResourcesKindOptions[keyof typeof AclResourcesKindOptions]

export const AclResourcesMatchOptions = {
	"exact": "exact",
	"prefix": "prefix",
} as const
export type AclResourcesMatchOptions = typeof AclResourcesMatchOptions[keyof typeof AclResourcesMatchOptions]
export type AclResourcesRecord = {
	actions?: RecordIdString[]
	active?: boolean
	created: IsoAutoDateString
	hidden?: boolean
	href?: string
	icon?: string
	id: string
	key: string
	kind: AclResourcesKindOptions
	label: string
	match?: AclResourcesMatchOptions
	parent?: RecordIdString
	search_label?: string
	sort?: number
	updated: IsoAutoDateString
}

export const AclRolesTypeOptions = {
	"demo": "demo",
	"user": "user",
	"superuser": "superuser",
	"admin": "admin",
	"superadmin": "superadmin",
	"system": "system",
	"developer": "developer",
} as const
export type AclRolesTypeOptions = typeof AclRolesTypeOptions[keyof typeof AclRolesTypeOptions]

export const AclRolesStatusOptions = {
	"active": "active",
	"passive": "passive",
} as const
export type AclRolesStatusOptions = typeof AclRolesStatusOptions[keyof typeof AclRolesStatusOptions]
export type AclRolesRecord = {
	created: IsoAutoDateString
	id: string
	label: string
	order?: number
	search_label: string
	status: AclRolesStatusOptions
	type: AclRolesTypeOptions
	updated: IsoAutoDateString
}

export const DemoCrudSelectOptionalMultipleOptions = {
	"html": "html",
	"css": "css",
	"javascript": "javascript",
} as const
export type DemoCrudSelectOptionalMultipleOptions = typeof DemoCrudSelectOptionalMultipleOptions[keyof typeof DemoCrudSelectOptionalMultipleOptions]

export const DemoCrudSelectOptionalSingleOptions = {
	"linux": "linux",
	"mac": "mac",
	"windows": "windows",
} as const
export type DemoCrudSelectOptionalSingleOptions = typeof DemoCrudSelectOptionalSingleOptions[keyof typeof DemoCrudSelectOptionalSingleOptions]
export type DemoCrudRecord = {
	bool_optional?: boolean
	created: IsoAutoDateString
	date_optional?: IsoDateString
	datetime_optional?: IsoDateString
	email_optional?: string
	file_optional_multiple?: FileNameString[]
	file_optional_single?: FileNameString
	id: string
	label?: string
	number_optional?: number
	relation_optional_multiple?: RecordIdString[]
	relation_optional_single?: RecordIdString
	search_label?: string
	select_optional_multiple?: DemoCrudSelectOptionalMultipleOptions[]
	select_optional_single?: DemoCrudSelectOptionalSingleOptions
	text_optional?: string
	text_required: string
	textarea_optional?: HTMLString
	updated: IsoAutoDateString
	url_optional?: string
}

export type DemoRelationInputMultipleRecord = {
	created: IsoAutoDateString
	id: string
	label?: string
	search_label?: string
	updated: IsoAutoDateString
}

export type DemoRelationInputSingleRecord = {
	created: IsoAutoDateString
	id: string
	label?: string
	search_label?: string
	updated: IsoAutoDateString
}

export const SysNotificationTypeOptions = {
	"notification": "notification",
	"message": "message",
} as const
export type SysNotificationTypeOptions = typeof SysNotificationTypeOptions[keyof typeof SysNotificationTypeOptions]
export type SysNotificationRecord = {
	created: IsoAutoDateString
	from?: RecordIdString
	from_label?: string
	id: string
	message: HTMLString
	read_by?: RecordIdString[]
	remove_by?: RecordIdString[]
	title: string
	to?: RecordIdString[]
	type: SysNotificationTypeOptions
	updated: IsoAutoDateString
}

export const SysSettingsDefaultLanguageOptions = {
	"tr": "tr",
	"en": "en",
} as const
export type SysSettingsDefaultLanguageOptions = typeof SysSettingsDefaultLanguageOptions[keyof typeof SysSettingsDefaultLanguageOptions]

export const SysSettingsDefaultThemeOptions = {
	"system": "system",
	"light": "light",
	"dark": "dark",
} as const
export type SysSettingsDefaultThemeOptions = typeof SysSettingsDefaultThemeOptions[keyof typeof SysSettingsDefaultThemeOptions]
export type SysSettingsRecord = {
	application_name?: string
	created: IsoAutoDateString
	default_language?: SysSettingsDefaultLanguageOptions
	default_theme?: SysSettingsDefaultThemeOptions
	id: string
	logo?: FileNameString
	maintenance_message?: string
	maintenance_mode?: boolean
	updated: IsoAutoDateString
}

export type SysUsersRecord = {
	avatar?: FileNameString
	created: IsoAutoDateString
	email: string
	emailVisibility?: boolean
	id: string
	label?: string
	name?: string
	password: string
	role?: RecordIdString[]
	search_label?: string
	surname?: string
	tokenKey: string
	updated: IsoAutoDateString
	verified?: boolean
}

// Response types include system fields and match responses from the PocketBase API
export type AuthoriginsResponse<Texpand = unknown> = Required<AuthoriginsRecord> & BaseSystemFields<Texpand>
export type ExternalauthsResponse<Texpand = unknown> = Required<ExternalauthsRecord> & BaseSystemFields<Texpand>
export type MfasResponse<Texpand = unknown> = Required<MfasRecord> & BaseSystemFields<Texpand>
export type OtpsResponse<Texpand = unknown> = Required<OtpsRecord> & BaseSystemFields<Texpand>
export type SuperusersResponse<Texpand = unknown> = Required<SuperusersRecord> & AuthSystemFields<Texpand>
export type AclActionsResponse<Texpand = unknown> = Required<AclActionsRecord> & BaseSystemFields<Texpand>
export type AclPermissionsResponse<Texpand = unknown> = Required<AclPermissionsRecord> & BaseSystemFields<Texpand>
export type AclResourcesResponse<Texpand = unknown> = Required<AclResourcesRecord> & BaseSystemFields<Texpand>
export type AclRolesResponse<Texpand = unknown> = Required<AclRolesRecord> & BaseSystemFields<Texpand>
export type DemoCrudResponse<Texpand = unknown> = Required<DemoCrudRecord> & BaseSystemFields<Texpand>
export type DemoRelationInputMultipleResponse<Texpand = unknown> = Required<DemoRelationInputMultipleRecord> & BaseSystemFields<Texpand>
export type DemoRelationInputSingleResponse<Texpand = unknown> = Required<DemoRelationInputSingleRecord> & BaseSystemFields<Texpand>
export type SysNotificationResponse<Texpand = unknown> = Required<SysNotificationRecord> & BaseSystemFields<Texpand>
export type SysSettingsResponse<Texpand = unknown> = Required<SysSettingsRecord> & BaseSystemFields<Texpand>
export type SysUsersResponse<Texpand = unknown> = Required<SysUsersRecord> & AuthSystemFields<Texpand>

// Types containing all Records and Responses, useful for creating typing helper functions

export type CollectionRecords = {
	_authOrigins: AuthoriginsRecord
	_externalAuths: ExternalauthsRecord
	_mfas: MfasRecord
	_otps: OtpsRecord
	_superusers: SuperusersRecord
	acl_actions: AclActionsRecord
	acl_permissions: AclPermissionsRecord
	acl_resources: AclResourcesRecord
	acl_roles: AclRolesRecord
	demo_crud: DemoCrudRecord
	demo_relation_input_multiple: DemoRelationInputMultipleRecord
	demo_relation_input_single: DemoRelationInputSingleRecord
	sys_notification: SysNotificationRecord
	sys_settings: SysSettingsRecord
	sys_users: SysUsersRecord
}

export type CollectionResponses = {
	_authOrigins: AuthoriginsResponse
	_externalAuths: ExternalauthsResponse
	_mfas: MfasResponse
	_otps: OtpsResponse
	_superusers: SuperusersResponse
	acl_actions: AclActionsResponse
	acl_permissions: AclPermissionsResponse
	acl_resources: AclResourcesResponse
	acl_roles: AclRolesResponse
	demo_crud: DemoCrudResponse
	demo_relation_input_multiple: DemoRelationInputMultipleResponse
	demo_relation_input_single: DemoRelationInputSingleResponse
	sys_notification: SysNotificationResponse
	sys_settings: SysSettingsResponse
	sys_users: SysUsersResponse
}

// Utility types for create/update operations

type ProcessCreateAndUpdateFields<T> = Omit<{
	// Omit AutoDate fields
	[K in keyof T as Extract<T[K], IsoAutoDateString> extends never ? K : never]: 
		// Convert FileNameString to File
		T[K] extends infer U ? 
			U extends (FileNameString | FileNameString[]) ? 
				U extends any[] ? File[] : File 
			: U
		: never
}, 'id'>

// Create type for Auth collections
export type CreateAuth<T> = {
	id?: RecordIdString
	email: string
	emailVisibility?: boolean
	password: string
	passwordConfirm: string
	verified?: boolean
} & ProcessCreateAndUpdateFields<T>

// Create type for Base collections
export type CreateBase<T> = {
	id?: RecordIdString
} & ProcessCreateAndUpdateFields<T>

// Update type for Auth collections
export type UpdateAuth<T> = Partial<
	Omit<ProcessCreateAndUpdateFields<T>, keyof AuthSystemFields>
> & {
	email?: string
	emailVisibility?: boolean
	oldPassword?: string
	password?: string
	passwordConfirm?: string
	verified?: boolean
}

// Update type for Base collections
export type UpdateBase<T> = Partial<
	Omit<ProcessCreateAndUpdateFields<T>, keyof BaseSystemFields>
>

// Get the correct create type for any collection
export type Create<T extends keyof CollectionResponses> =
	CollectionResponses[T] extends AuthSystemFields
		? CreateAuth<CollectionRecords[T]>
		: CreateBase<CollectionRecords[T]>

// Get the correct update type for any collection
export type Update<T extends keyof CollectionResponses> =
	CollectionResponses[T] extends AuthSystemFields
		? UpdateAuth<CollectionRecords[T]>
		: UpdateBase<CollectionRecords[T]>

// Type for usage with type asserted PocketBase instance
// https://github.com/pocketbase/js-sdk#specify-typescript-definitions

export type TypedPocketBase = {
	collection<T extends keyof CollectionResponses>(
		idOrName: T
	): RecordService<CollectionResponses[T]>
} & PocketBase
