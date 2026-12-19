import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('operator'),
  tenantId: text('tenant_id'),
  azienda: text('azienda'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const telemetryRecords = pgTable('telemetry_records', {
  id: text('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  ownerUid: text('owner_uid').notNull(),
  stabilimentoId: text('stabilimento_id').notNull(),
  stabilimentoNome: text('stabilimento_nome').notNull(),
  azienda: text('azienda').notNull(),
  fonte: text('fonte').notNull(),
  packetType: text('packet_type').notNull().default('SUMMARY_20M'),
  signatureVerified: boolean('signature_verified').notNull().default(false),
  payloadHash: text('payload_hash'),
  alertedParamsJson: jsonb('alerted_params_json').$type<Record<string, any>>(),
  summaryStatsJson: jsonb('summary_stats_json').$type<Record<string, any>>(),
  timestampFormatted: text('timestamp_formatted').notNull(),
  timestampIso: text('timestamp_iso').notNull(),
  timestampEpoch: bigint('timestamp_epoch', { mode: 'number' }).notNull(),
  indiceSaluteGlobale: real('indice_salute_globale').notNull(),
  oee: real('oee').notNull(),
  criticiCount: integer('critici_count').notNull(),
  attenzioneCount: integer('attenzione_count').notNull(),
  normaliCount: integer('normali_count').notNull(),
  throughputPalletOra: real('throughput_pallet_ora').notNull(),
  potenzaAssorbitaKw: real('potenza_assorbita_kw').notNull(),
  bemaVibrazioneG: real('bema_vibrazione_g').notNull(),
  bemaRpm: real('bema_rpm').notNull(),
  lgvSoc: real('lgv_soc').notNull(),
  baieRitardoMin: real('baie_ritardo_min').notNull(),
  macchinariJson: jsonb('macchinari_json').$type<Record<string, any>>(),
  calcoliJson: jsonb('calcoli_json').$type<Array<Record<string, any>>>(),
  encyclopediaId: text('encyclopedia_id'),
  templateCode: text('template_code'),
  machineInstanceId: text('machine_instance_id'),
  universalMetricsJson: jsonb('universal_metrics_json').$type<Record<string, any>>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const plants = pgTable('plants', {
  id: text('id').primaryKey(),
  nome: text('nome').notNull(),
  azienda: text('azienda').notNull(),
  numeroStabilimento: integer('numero_stabilimento').notNull().default(1),
  sito: text('sito'),
  endpoint: text('endpoint'),
  plcIp: text('plc_ip'),
  topologyJson: jsonb('topology_json').$type<Record<string, any>>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const weeklyReports = pgTable('weekly_reports', {
  id: text('id').primaryKey(),
  stabilimentoId: text('stabilimento_id').notNull(),
  stabilimentoNome: text('stabilimento_nome').notNull(),
  azienda: text('azienda').notNull(),
  weekStartIso: text('week_start_iso').notNull(),
  weekEndIso: text('week_end_iso').notNull(),
  weekStartEpoch: bigint('week_start_epoch', { mode: 'number' }).notNull(),
  weekEndEpoch: bigint('week_end_epoch', { mode: 'number' }).notNull(),
  totalPacketsAnalyzed: integer('total_packets_analyzed').notNull().default(0),
  alertsCount: integer('alerts_count').notNull().default(0),
  summariesCount: integer('summaries_count').notNull().default(0),
  aggregatesJson: jsonb('aggregates_json').$type<Record<string, any>>().notNull(),
  recipientsJson: jsonb('recipients_json').$type<string[]>().notNull(),
  pdfHashSha256: text('pdf_hash_sha256').notNull(),
  pdfBase64: text('pdf_base64'),
  emailSent: boolean('email_sent').notNull().default(false),
  emailMessageId: text('email_message_id'),
  emailError: text('email_error'),
  detailedRowsDeleted: integer('detailed_rows_deleted').notNull().default(0),
  syntheticRecordId: text('synthetic_record_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const plantOverrides = pgTable('plant_overrides', {
  id: text('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  ownerUid: text('owner_uid').notNull(),
  stabilimentoId: text('stabilimento_id').notNull(),
  sourceLabel: text('source_label').notNull(),
  fileNames: jsonb('file_names').$type<string[]>(),
  paramCount: integer('param_count').notNull().default(0),
  inputsJson: jsonb('inputs_json').$type<Record<string, any>>().notNull(),
  machineOverridesJson: jsonb('machine_overrides_json').$type<Record<string, any>>(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  telemetryRecords: many(telemetryRecords),
  plantOverrides: many(plantOverrides),
}));

export const telemetryRecordsRelations = relations(telemetryRecords, ({ one }) => ({
  owner: one(users, {
    fields: [telemetryRecords.userId],
    references: [users.id],
  }),
}));

export const plantOverridesRelations = relations(plantOverrides, ({ one }) => ({
  owner: one(users, {
    fields: [plantOverrides.userId],
    references: [users.id],
  }),
}));
