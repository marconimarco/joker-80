import { relations } from 'drizzle-orm';
import {
  bigint,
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
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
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
