/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const snapshot = [
			{
				createRule: null,
				deleteRule: null,
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text455797646',
						max: 0,
						min: 0,
						name: 'collectionRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text127846527',
						max: 0,
						min: 0,
						name: 'recordRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text1582905952',
						max: 0,
						min: 0,
						name: 'method',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: true,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: true,
						type: 'autodate'
					}
				],
				id: 'pbc_2279338944',
				indexes: ['CREATE INDEX `idx_mfas_collectionRef_recordRef` ON `_mfas` (collectionRef,recordRef)'],
				listRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				name: '_mfas',
				system: true,
				type: 'base',
				updateRule: null,
				viewRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId"
			},
			{
				createRule: null,
				deleteRule: null,
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text455797646',
						max: 0,
						min: 0,
						name: 'collectionRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text127846527',
						max: 0,
						min: 0,
						name: 'recordRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						cost: 8,
						help: '',
						hidden: true,
						id: 'password901924565',
						max: 0,
						min: 0,
						name: 'password',
						pattern: '',
						presentable: false,
						required: true,
						system: true,
						type: 'password'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: true,
						id: 'text3866985172',
						max: 0,
						min: 0,
						name: 'sentTo',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: true,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: true,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: true,
						type: 'autodate'
					}
				],
				id: 'pbc_1638494021',
				indexes: ['CREATE INDEX `idx_otps_collectionRef_recordRef` ON `_otps` (collectionRef, recordRef)'],
				listRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				name: '_otps',
				system: true,
				type: 'base',
				updateRule: null,
				viewRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId"
			},
			{
				createRule: null,
				deleteRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text455797646',
						max: 0,
						min: 0,
						name: 'collectionRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text127846527',
						max: 0,
						min: 0,
						name: 'recordRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text2462348188',
						max: 0,
						min: 0,
						name: 'provider',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text1044722854',
						max: 0,
						min: 0,
						name: 'providerId',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: true,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: true,
						type: 'autodate'
					}
				],
				id: 'pbc_2281828961',
				indexes: [
					'CREATE UNIQUE INDEX `idx_externalAuths_record_provider` ON `_externalAuths` (collectionRef, recordRef, provider)',
					'CREATE UNIQUE INDEX `idx_externalAuths_collection_provider` ON `_externalAuths` (collectionRef, provider, providerId)'
				],
				listRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				name: '_externalAuths',
				system: true,
				type: 'base',
				updateRule: null,
				viewRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId"
			},
			{
				createRule: null,
				deleteRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text455797646',
						max: 0,
						min: 0,
						name: 'collectionRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text127846527',
						max: 0,
						min: 0,
						name: 'recordRef',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text4228609354',
						max: 0,
						min: 0,
						name: 'fingerprint',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: true,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: true,
						type: 'autodate'
					}
				],
				id: 'pbc_4275539003',
				indexes: ['CREATE UNIQUE INDEX `idx_authOrigins_unique_pairs` ON `_authOrigins` (collectionRef, recordRef, fingerprint)'],
				listRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId",
				name: '_authOrigins',
				system: true,
				type: 'base',
				updateRule: null,
				viewRule: "@request.auth.id != '' && recordRef = @request.auth.id && collectionRef = @request.auth.collectionId"
			},
			{
				authAlert: {
					emailTemplate: {
						body: "<p>Hello,</p>\n<p>We noticed a login to your {APP_NAME} account from a new location.</p>\n<p>If this was you, you may disregard this email.</p>\n<p><strong>If this wasn't you, you should immediately change your {APP_NAME} account password to revoke access from all other locations.</strong></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>",
						subject: 'Login from a new location'
					},
					enabled: true
				},
				authRule: '',
				authToken: {
					duration: 86400
				},
				confirmEmailChangeTemplate: {
					body: '<p>Hello,</p>\n<p>Click on the button below to confirm your new email address.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-email-change/{TOKEN}" target="_blank" rel="noopener">Confirm new email</a>\n</p>\n<p><i>If you didn\'t ask to change your email address, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Confirm your {APP_NAME} new email address'
				},
				createRule: null,
				deleteRule: null,
				emailChangeToken: {
					duration: 1800
				},
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						cost: 0,
						help: '',
						hidden: true,
						id: 'password901924565',
						max: 0,
						min: 8,
						name: 'password',
						pattern: '',
						presentable: false,
						required: true,
						system: true,
						type: 'password'
					},
					{
						autogeneratePattern: '[a-zA-Z0-9]{50}',
						help: '',
						hidden: true,
						id: 'text2504183744',
						max: 60,
						min: 30,
						name: 'tokenKey',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						exceptDomains: [],
						help: '',
						hidden: false,
						id: 'email3885137012',
						name: 'email',
						onlyDomains: [],
						presentable: false,
						required: true,
						system: true,
						type: 'email'
					},
					{
						help: '',
						hidden: false,
						id: 'bool1547992806',
						name: 'emailVisibility',
						presentable: false,
						required: false,
						system: true,
						type: 'bool'
					},
					{
						help: '',
						hidden: false,
						id: 'bool256245529',
						name: 'verified',
						presentable: false,
						required: false,
						system: true,
						type: 'bool'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: true,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: true,
						type: 'autodate'
					}
				],
				fileToken: {
					duration: 180
				},
				id: 'pbc_3142635823',
				indexes: [
					'CREATE UNIQUE INDEX `idx_tokenKey_pbc_3142635823` ON `_superusers` (`tokenKey`)',
					"CREATE UNIQUE INDEX `idx_email_pbc_3142635823` ON `_superusers` (`email`) WHERE `email` != ''"
				],
				listRule: null,
				manageRule: null,
				mfa: {
					duration: 1800,
					enabled: false,
					rule: ''
				},
				name: '_superusers',
				oauth2: {
					enabled: false,
					mappedFields: {
						avatarURL: '',
						id: '',
						name: '',
						username: ''
					}
				},
				otp: {
					duration: 180,
					emailTemplate: {
						body: "<p>Hello,</p>\n<p>Your one-time password is: <strong>{OTP}</strong></p>\n<p><i>If you didn't ask for the one-time password, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>",
						subject: 'OTP for {APP_NAME}'
					},
					enabled: false,
					length: 8
				},
				passwordAuth: {
					enabled: true,
					identityFields: ['email']
				},
				passwordResetToken: {
					duration: 1800
				},
				resetPasswordTemplate: {
					body: '<p>Hello,</p>\n<p>Click on the button below to reset your password.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-password-reset/{TOKEN}" target="_blank" rel="noopener">Reset password</a>\n</p>\n<p><i>If you didn\'t ask to reset your password, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Reset your {APP_NAME} password'
				},
				system: true,
				type: 'auth',
				updateRule: null,
				verificationTemplate: {
					body: '<p>Hello,</p>\n<p>Thank you for joining us at {APP_NAME}.</p>\n<p>Click on the button below to verify your email address.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-verification/{TOKEN}" target="_blank" rel="noopener">Verify</a>\n</p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Verify your {APP_NAME} email'
				},
				verificationToken: {
					duration: 259200
				},
				viewRule: null
			},
			{
				authAlert: {
					emailTemplate: {
						body: "<p>Hello,</p>\n<p>We noticed a login to your {APP_NAME} account from a new location.</p>\n<p>If this was you, you may disregard this email.</p>\n<p><strong>If this wasn't you, you should immediately change your {APP_NAME} account password to revoke access from all other locations.</strong></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>",
						subject: 'Login from a new location'
					},
					enabled: true
				},
				authRule: 'verified = true',
				authToken: {
					duration: 7200
				},
				confirmEmailChangeTemplate: {
					body: '<p>Hello,</p>\n<p>Click on the button below to confirm your new email address.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-email-change/{TOKEN}" target="_blank" rel="noopener">Confirm new email</a>\n</p>\n<p><i>If you didn\'t ask to change your email address, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Confirm your {APP_NAME} new email address'
				},
				createRule:
					'// rol: aktif, admin ve üstü; verilen roller kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(@request.body.role:isset = false || @request.body.role:length = 0 || @request.auth.role.level >= @request.body.role.level)',
				deleteRule:
					'// rol: aktif, admin ve üstü; hedefin seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role:length = 0 || @request.auth.role.level >= role.level)',
				emailChangeToken: {
					duration: 1800
				},
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						cost: 0,
						help: '',
						hidden: true,
						id: 'password901924565',
						max: 0,
						min: 8,
						name: 'password',
						pattern: '',
						presentable: false,
						required: true,
						system: true,
						type: 'password'
					},
					{
						autogeneratePattern: '[a-zA-Z0-9]{50}',
						help: '',
						hidden: true,
						id: 'text2504183744',
						max: 60,
						min: 30,
						name: 'tokenKey',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: true,
						type: 'text'
					},
					{
						exceptDomains: [],
						help: '',
						hidden: false,
						id: 'email3885137012',
						name: 'email',
						onlyDomains: [],
						presentable: false,
						required: true,
						system: true,
						type: 'email'
					},
					{
						help: '',
						hidden: false,
						id: 'bool1547992806',
						name: 'emailVisibility',
						presentable: false,
						required: false,
						system: true,
						type: 'bool'
					},
					{
						help: '',
						hidden: false,
						id: 'bool256245529',
						name: 'verified',
						presentable: false,
						required: false,
						system: true,
						type: 'bool'
					},
					{
						cascadeDelete: false,
						collectionId: 'pbc_1452049888',
						help: '',
						hidden: false,
						id: 'relation1466534506',
						maxSelect: 999,
						minSelect: 0,
						name: 'role',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 0,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 0,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text1579384326',
						max: 255,
						min: 0,
						name: 'name',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text3883309839',
						max: 0,
						min: 0,
						name: 'surname',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						help: '',
						hidden: false,
						id: 'file376926767',
						maxSelect: 1,
						maxSize: 0,
						mimeTypes: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp'],
						name: 'avatar',
						presentable: false,
						protected: false,
						required: false,
						system: false,
						thumbs: [],
						type: 'file'
					}
				],
				fileToken: {
					duration: 180
				},
				id: '_pb_users_auth_',
				indexes: [
					'CREATE UNIQUE INDEX `idx_tokenKey__pb_users_auth_` ON `sys_users` (`tokenKey`)',
					"CREATE UNIQUE INDEX `idx_email__pb_users_auth_` ON `sys_users` (`email`) WHERE `email` != ''"
				],
				listRule:
					'// rol: aktif; kendisi ya da admin ve üstü roller (yetki ekranı).\n(id = @request.auth.id || @request.auth.role.level ?>= 300) && \n@request.auth.role.status ?= "active"',
				manageRule:
					'// şifre, e-posta, verified: aktif, admin ve üstü; hedefin seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role:length = 0 || @request.auth.role.level >= role.level)',
				mfa: {
					duration: 1800,
					enabled: false,
					rule: ''
				},
				name: 'sys_users',
				oauth2: {
					enabled: false,
					mappedFields: {
						avatarURL: '',
						id: '',
						name: '',
						username: ''
					}
				},
				otp: {
					duration: 180,
					emailTemplate: {
						body: "<p>Hello,</p>\n<p>Your one-time password is: <strong>{OTP}</strong></p>\n<p><i>If you didn't ask for the one-time password, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>",
						subject: 'OTP for {APP_NAME}'
					},
					enabled: false,
					length: 8
				},
				passwordAuth: {
					enabled: true,
					identityFields: ['email']
				},
				passwordResetToken: {
					duration: 1800
				},
				resetPasswordTemplate: {
					body: '<p>Hello,</p>\n<p>Click on the button below to reset your password.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-password-reset/{TOKEN}" target="_blank" rel="noopener">Reset password</a>\n</p>\n<p><i>If you didn\'t ask to reset your password, you can ignore this email.</i></p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Reset your {APP_NAME} password'
				},
				system: false,
				type: 'auth',
				updateRule:
					'// rol: aktif, admin ve üstü; hedefin ve verilen rollerin seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role:length = 0 || @request.auth.role.level >= role.level) &&\n(@request.body.role:isset = false || @request.body.role:length = 0 || @request.auth.role.level >= @request.body.role.level)',
				verificationTemplate: {
					body: '<p>Hello,</p>\n<p>Thank you for joining us at {APP_NAME}.</p>\n<p>Click on the button below to verify your email address.</p>\n<p>\n  <a class="btn" href="{APP_URL}/_/#/auth/confirm-verification/{TOKEN}" target="_blank" rel="noopener">Verify</a>\n</p>\n<p>\n  Thanks,<br/>\n  {APP_NAME} team\n</p>',
					subject: 'Verify your {APP_NAME} email'
				},
				verificationToken: {
					duration: 259200
				},
				viewRule:
					'// rol: aktif; kendisi ya da admin ve üstü roller (yetki ekranı).\n(id = @request.auth.id || @request.auth.role.level ?>= 300) && \n@request.auth.role.status ?= "active"'
			},
			{
				createRule:
					'// rol: aktif, admin ve üstü; yeni rolün seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n@request.auth.role.level >= @request.body.level',
				deleteRule:
					'// rol: aktif, admin ve üstü; rolün seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n@request.auth.role.level >= level',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'select2363381545',
						maxSelect: 1,
						name: 'type',
						presentable: false,
						required: true,
						system: false,
						type: 'select',
						values: ['demo', 'user', 'superuser', 'admin', 'superadmin', 'system', 'developer']
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text724990059',
						max: 255,
						min: 3,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text4135340389',
						max: 255,
						min: 3,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'select1542800728',
						maxSelect: 1,
						name: 'status',
						presentable: false,
						required: true,
						system: false,
						type: 'select',
						values: ['active', 'passive']
					},
					{
						help: '',
						hidden: false,
						id: 'number4113142680',
						max: null,
						min: null,
						name: 'level',
						onlyInt: false,
						presentable: false,
						required: false,
						system: false,
						type: 'number'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_1452049888',
				indexes: [],
				listRule:
					'// rol: aktif; kendi rolleri; demo rolü (0), admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  id ?= @request.auth.role.id ||\n  @request.auth.role.level ?= 0 ||\n  @request.auth.role.level ?>= 300\n)',
				name: 'acl_roles',
				system: false,
				type: 'base',
				updateRule:
					'// rol: aktif, admin ve üstü; rolün eski ve yeni seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n@request.auth.role.level >= level &&\n(@request.body.level:isset = false || @request.auth.role.level >= @request.body.level)',
				viewRule:
					'// rol: aktif; kendi rolleri; demo rolü (0), admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  id ?= @request.auth.role.id ||\n  @request.auth.role.level ?= 0 ||\n  @request.auth.role.level ?>= 300\n)'
			},
			{
				createRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				deleteRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'file836289296',
						maxSelect: 10,
						maxSize: 1048576,
						mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'],
						name: 'file_optional_multiple',
						presentable: false,
						protected: false,
						required: false,
						system: false,
						thumbs: [],
						type: 'file'
					},
					{
						help: '',
						hidden: false,
						id: 'file1983793240',
						maxSelect: 0,
						maxSize: 1048576,
						mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'],
						name: 'file_optional_single',
						presentable: false,
						protected: false,
						required: false,
						system: false,
						thumbs: [],
						type: 'file'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text1457072411',
						max: 255,
						min: 3,
						name: 'text_required',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text733748550',
						max: 255,
						min: 0,
						name: 'text_optional',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 0,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 0,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'select1097342427',
						maxSelect: 3,
						name: 'select_optional_multiple',
						presentable: false,
						required: false,
						system: false,
						type: 'select',
						values: ['html', 'css', 'javascript']
					},
					{
						help: '',
						hidden: false,
						id: 'select1019387187',
						maxSelect: 0,
						name: 'select_optional_single',
						presentable: false,
						required: false,
						system: false,
						type: 'select',
						values: ['linux', 'mac', 'windows']
					},
					{
						cascadeDelete: false,
						collectionId: 'pbc_3065422620',
						help: '',
						hidden: false,
						id: 'relation3936028898',
						maxSelect: 10,
						minSelect: 0,
						name: 'relation_optional_multiple',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						cascadeDelete: false,
						collectionId: 'pbc_3017479042',
						help: '',
						hidden: false,
						id: 'relation380898181',
						maxSelect: 0,
						minSelect: 0,
						name: 'relation_optional_single',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						help: '',
						hidden: false,
						id: 'bool1725799540',
						name: 'bool_optional',
						presentable: false,
						required: false,
						system: false,
						type: 'bool'
					},
					{
						help: '',
						hidden: false,
						id: 'date1590425842',
						max: '',
						min: '',
						name: 'date_optional',
						presentable: false,
						required: false,
						system: false,
						type: 'date'
					},
					{
						help: '',
						hidden: false,
						id: 'date3967440891',
						max: '',
						min: '',
						name: 'datetime_optional',
						presentable: false,
						required: false,
						system: false,
						type: 'date'
					},
					{
						exceptDomains: [],
						help: '',
						hidden: false,
						id: 'email2526580253',
						name: 'email_optional',
						onlyDomains: [],
						presentable: false,
						required: false,
						system: false,
						type: 'email'
					},
					{
						help: '',
						hidden: false,
						id: 'number502031531',
						max: null,
						min: null,
						name: 'number_optional',
						onlyInt: false,
						presentable: false,
						required: false,
						system: false,
						type: 'number'
					},
					{
						exceptDomains: [],
						help: '',
						hidden: false,
						id: 'url4288610269',
						name: 'url_optional',
						onlyDomains: [],
						presentable: false,
						required: false,
						system: false,
						type: 'url'
					},
					{
						convertURLs: false,
						help: '',
						hidden: false,
						id: 'editor4141411323',
						maxSize: 0,
						name: 'textarea_optional',
						presentable: false,
						required: false,
						system: false,
						type: 'editor'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_3562506448',
				indexes: [],
				listRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				name: 'demo_crud',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				viewRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"'
			},
			{
				createRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				deleteRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 0,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 0,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_3065422620',
				indexes: [],
				listRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				name: 'demo_relation_input_multiple',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				viewRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"'
			},
			{
				createRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				deleteRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 0,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 0,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_3017479042',
				indexes: [],
				listRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"',
				name: 'demo_relation_input_single',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				viewRule: '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"'
			},
			{
				createRule:
					'// Kendi adına gönderir (from_label hook\'ta from\'dan yazılır); herkese duyuru (to boş): admin ve üstü (level >= 300)\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.body.from = @request.auth.id &&\n(@request.body.to:length > 0 || @request.auth.role.level ?>= 300)\n',
				deleteRule: null,
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						cascadeDelete: false,
						collectionId: '_pb_users_auth_',
						help: '',
						hidden: false,
						id: 'relation3105530224',
						maxSelect: 0,
						minSelect: 0,
						name: 'from',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text936474103',
						max: 0,
						min: 0,
						name: 'from_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						cascadeDelete: false,
						collectionId: '_pb_users_auth_',
						help: '',
						hidden: false,
						id: 'relation2375276105',
						maxSelect: 100,
						minSelect: 0,
						name: 'to',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text724990059',
						max: 255,
						min: 0,
						name: 'title',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						convertURLs: false,
						help: '',
						hidden: false,
						id: 'editor3065852031',
						maxSize: 0,
						name: 'message',
						presentable: false,
						required: true,
						system: false,
						type: 'editor'
					},
					{
						help: '',
						hidden: false,
						id: 'select1274211008',
						maxSelect: 0,
						name: 'type',
						presentable: false,
						required: true,
						system: false,
						type: 'select',
						values: ['notification', 'message']
					},
					{
						cascadeDelete: false,
						collectionId: '_pb_users_auth_',
						help: '',
						hidden: false,
						id: 'relation3074823948',
						maxSelect: 100000,
						minSelect: 0,
						name: 'read_by',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						cascadeDelete: false,
						collectionId: '_pb_users_auth_',
						help: '',
						hidden: false,
						id: 'relation3490478822',
						maxSelect: 100000,
						minSelect: 0,
						name: 'remove_by',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_2580846381',
				indexes: [],
				listRule:
					'// Aktif rolü olan kullanıcı; kendisine gelen, herkese giden veya kendi gönderdiği bildirimleri görür.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(@request.auth.id ?= to.id || to:length = 0 || from = @request.auth.id)\n\n',
				name: 'sys_notification',
				system: false,
				type: 'base',
				updateRule:
					'// Yalnızca read_by/remove_by değişebilir; yeni alanları da buraya kilitle.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(to:length = 0 || to.id ?= @request.auth.id || from = @request.auth.id) &&\nremove_by.id != @request.auth.id &&\n@request.body.title:changed = false &&\n@request.body.message:changed = false &&\n@request.body.to:changed = false &&\n@request.body.from:changed = false &&\n@request.body.from_label:changed = false &&\n@request.body.type:changed = false\n\n',
				viewRule:
					'// Aktif rolü olan kullanıcı; kendisine gelen, herkese giden veya kendi gönderdiği bildirimleri görür.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(@request.auth.id ?= to.id || to:length = 0 || from = @request.auth.id)\n\n'
			},
			{
				createRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				deleteRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text2848921230',
						max: 100,
						min: 0,
						name: 'application_name',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						help: '',
						hidden: false,
						id: 'file3834550803',
						maxSelect: 1,
						maxSize: 1048576,
						mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
						name: 'logo',
						presentable: false,
						protected: false,
						required: false,
						system: false,
						thumbs: [],
						type: 'file'
					},
					{
						help: '',
						hidden: false,
						id: 'select3533652475',
						maxSelect: 1,
						name: 'default_language',
						presentable: false,
						required: false,
						system: false,
						type: 'select',
						values: ['tr', 'en']
					},
					{
						help: '',
						hidden: false,
						id: 'select2119414534',
						maxSelect: 1,
						name: 'default_theme',
						presentable: false,
						required: false,
						system: false,
						type: 'select',
						values: ['system', 'light', 'dark']
					},
					{
						help: '',
						hidden: false,
						id: 'bool1490626407',
						name: 'maintenance_mode',
						presentable: false,
						required: false,
						system: false,
						type: 'bool'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text3477829101',
						max: 300,
						min: 0,
						name: 'maintenance_message',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					}
				],
				id: 'pbc_3389289099',
				indexes: [],
				listRule: null,
				name: 'sys_settings',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				viewRule: ''
			},
			{
				createRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				deleteRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text2324736937',
						max: 50,
						min: 0,
						name: 'key',
						pattern: '^[a-z0-9_]+$',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 200,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 200,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'number1361375778',
						max: null,
						min: null,
						name: 'sort',
						onlyInt: true,
						presentable: false,
						required: false,
						system: false,
						type: 'number'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_acl_actions',
				indexes: ['CREATE UNIQUE INDEX `idx_acl_actions_key` ON `acl_actions` (`key`)'],
				listRule: '@request.auth.id != ""',
				name: 'acl_actions',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				viewRule: '@request.auth.id != ""'
			},
			{
				createRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				deleteRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text2324736937',
						max: 100,
						min: 0,
						name: 'key',
						pattern: '^[a-z0-9_.]+$',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 200,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 200,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'select1002749145',
						maxSelect: 1,
						name: 'kind',
						presentable: false,
						required: true,
						system: false,
						type: 'select',
						values: ['module', 'group', 'page', 'feature']
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text1704208859',
						max: 50,
						min: 0,
						name: 'icon',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text888727361',
						max: 300,
						min: 0,
						name: 'href',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						help: '',
						hidden: false,
						id: 'select2052834565',
						maxSelect: 1,
						name: 'match',
						presentable: false,
						required: false,
						system: false,
						type: 'select',
						values: ['exact', 'prefix']
					},
					{
						help: '',
						hidden: false,
						id: 'number1361375778',
						max: null,
						min: null,
						name: 'sort',
						onlyInt: true,
						presentable: false,
						required: false,
						system: false,
						type: 'number'
					},
					{
						help: '',
						hidden: false,
						id: 'bool1260321794',
						name: 'active',
						presentable: false,
						required: false,
						system: false,
						type: 'bool'
					},
					{
						help: '',
						hidden: false,
						id: 'bool2287856061',
						name: 'hidden',
						presentable: false,
						required: false,
						system: false,
						type: 'bool'
					},
					{
						cascadeDelete: false,
						collectionId: 'pbc_acl_actions',
						help: '',
						hidden: false,
						id: 'relation88666607',
						maxSelect: 99,
						minSelect: 0,
						name: 'actions',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						cascadeDelete: false,
						collectionId: 'pbc_acl_resources',
						help: '',
						hidden: false,
						id: 'relation1032740943',
						maxSelect: 1,
						minSelect: 0,
						name: 'parent',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					}
				],
				id: 'pbc_acl_resources',
				indexes: ['CREATE UNIQUE INDEX `idx_acl_resources_key` ON `acl_resources` (`key`)', 'CREATE INDEX `idx_acl_resources_parent` ON `acl_resources` (`parent`)'],
				listRule: '@request.auth.id != ""',
				name: 'acl_resources',
				system: false,
				type: 'base',
				updateRule: '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300',
				viewRule: '@request.auth.id != ""'
			},
			{
				createRule:
					'// rol: aktif, admin ve üstü; satırın rolünün ya da kullanıcısının seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role = "" || @request.auth.role.level >= role.level) &&\n(user = "" || user.role:length = 0 || @request.auth.role.level >= user.role.level)',
				deleteRule:
					'// rol: aktif, admin ve üstü; satırın rolünün ya da kullanıcısının seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role = "" || @request.auth.role.level >= role.level) &&\n(user = "" || user.role:length = 0 || @request.auth.role.level >= user.role.level)',
				fields: [
					{
						autogeneratePattern: '[a-z0-9]{15}',
						help: '',
						hidden: false,
						id: 'text3208210256',
						max: 15,
						min: 15,
						name: 'id',
						pattern: '^[a-z0-9]+$',
						presentable: false,
						primaryKey: true,
						required: true,
						system: true,
						type: 'text'
					},
					{
						cascadeDelete: true,
						collectionId: 'pbc_acl_resources',
						help: '',
						hidden: false,
						id: 'relation3163681814',
						maxSelect: 1,
						minSelect: 0,
						name: 'resource',
						presentable: false,
						required: true,
						system: false,
						type: 'relation'
					},
					{
						cascadeDelete: true,
						collectionId: 'pbc_acl_actions',
						help: '',
						hidden: false,
						id: 'relation1204587666',
						maxSelect: 1,
						minSelect: 0,
						name: 'action',
						presentable: false,
						required: true,
						system: false,
						type: 'relation'
					},
					{
						cascadeDelete: true,
						collectionId: 'pbc_1452049888',
						help: '',
						hidden: false,
						id: 'relation1466534506',
						maxSelect: 1,
						minSelect: 0,
						name: 'role',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						cascadeDelete: true,
						collectionId: '_pb_users_auth_',
						help: '',
						hidden: false,
						id: 'relation2375276105',
						maxSelect: 1,
						minSelect: 0,
						name: 'user',
						presentable: false,
						required: false,
						system: false,
						type: 'relation'
					},
					{
						help: '',
						hidden: false,
						id: 'select3059782130',
						maxSelect: 1,
						name: 'effect',
						presentable: false,
						required: true,
						system: false,
						type: 'select',
						values: ['allow', 'deny']
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text245846248',
						max: 200,
						min: 0,
						name: 'label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: true,
						system: false,
						type: 'text'
					},
					{
						autogeneratePattern: '',
						help: '',
						hidden: false,
						id: 'text982684417',
						max: 200,
						min: 0,
						name: 'search_label',
						pattern: '',
						presentable: false,
						primaryKey: false,
						required: false,
						system: false,
						type: 'text'
					},
					{
						hidden: false,
						id: 'autodate2990389176',
						name: 'created',
						onCreate: true,
						onUpdate: false,
						presentable: false,
						system: false,
						type: 'autodate'
					},
					{
						hidden: false,
						id: 'autodate3332085495',
						name: 'updated',
						onCreate: true,
						onUpdate: true,
						presentable: false,
						system: false,
						type: 'autodate'
					}
				],
				id: 'pbc_acl_permissions',
				indexes: [
					'CREATE UNIQUE INDEX `idx_acl_permissions_cell` ON `acl_permissions` (`resource`, `action`, `role`, `user`)',
					'CREATE INDEX `idx_acl_permissions_role` ON `acl_permissions` (`role`)',
					'CREATE INDEX `idx_acl_permissions_user` ON `acl_permissions` (`user`)'
				],
				listRule:
					'// rol: aktif; kendi satırları, rolünün satırları ve Herkes satırları; admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  user = @request.auth.id ||\n  (user = "" && (role = "" || role ?= @request.auth.role.id)) ||\n  @request.auth.role.level ?>= 300\n)',
				name: 'acl_permissions',
				system: false,
				type: 'base',
				updateRule:
					'// rol: aktif, admin ve üstü; satırın rolünün ya da kullanıcısının seviyesi kendi seviyesini aşamaz.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300 &&\n(role = "" || @request.auth.role.level >= role.level) &&\n(user = "" || user.role:length = 0 || @request.auth.role.level >= user.role.level) &&\n@request.body.role:changed = false &&\n@request.body.user:changed = false',
				viewRule:
					'// rol: aktif; kendi satırları, rolünün satırları ve Herkes satırları; admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  user = @request.auth.id ||\n  (user = "" && (role = "" || role ?= @request.auth.role.id)) ||\n  @request.auth.role.level ?>= 300\n)'
			}
		];

		return app.importCollections(snapshot, false);
	},
	(app) => {
		return null;
	}
);
