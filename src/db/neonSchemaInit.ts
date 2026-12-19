import { getNeonPool, isNeonDatabaseActive } from './index.ts';

const NEON_BOOTSTRAP_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" serial PRIMARY KEY NOT NULL,
    "uid" text NOT NULL UNIQUE,
    "email" text NOT NULL,
    "display_name" text,
    "role" text NOT NULL DEFAULT 'operator',
    "tenant_id" text,
    "azienda" text,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS "telemetry_records" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" integer REFERENCES "users"("id") ON DELETE SET NULL,
    "owner_uid" text NOT NULL,
    "stabilimento_id" text NOT NULL,
    "stabilimento_nome" text NOT NULL,
    "azienda" text NOT NULL,
    "fonte" text NOT NULL,
    "packet_type" text NOT NULL DEFAULT 'SUMMARY_20M',
    "signature_verified" boolean NOT NULL DEFAULT false,
    "payload_hash" text,
    "alerted_params_json" jsonb,
    "summary_stats_json" jsonb,
    "timestamp_formatted" text NOT NULL,
    "timestamp_iso" text NOT NULL,
    "timestamp_epoch" bigint NOT NULL,
    "indice_salute_globale" real NOT NULL,
    "oee" real NOT NULL,
    "critici_count" integer NOT NULL,
    "attenzione_count" integer NOT NULL,
    "normali_count" integer NOT NULL,
    "throughput_pallet_ora" real NOT NULL,
    "potenza_assorbita_kw" real NOT NULL,
    "bema_vibrazione_g" real NOT NULL,
    "bema_rpm" real NOT NULL,
    "lgv_soc" real NOT NULL,
    "baie_ritardo_min" real NOT NULL,
    "macchinari_json" jsonb,
    "calcoli_json" jsonb,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now()
  )`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "packet_type" text NOT NULL DEFAULT 'SUMMARY_20M'`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "signature_verified" boolean NOT NULL DEFAULT false`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "payload_hash" text`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "alerted_params_json" jsonb`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "summary_stats_json" jsonb`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "encyclopedia_id" text`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "template_code" text`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "machine_instance_id" text`,
  `ALTER TABLE "telemetry_records" ADD COLUMN IF NOT EXISTS "universal_metrics_json" jsonb`,
  `CREATE INDEX IF NOT EXISTS "idx_telemetry_plant_epoch" ON "telemetry_records" ("stabilimento_id", "timestamp_epoch")`,
  `CREATE INDEX IF NOT EXISTS "idx_telemetry_enc_id" ON "telemetry_records" ("encyclopedia_id")`,
  `CREATE TABLE IF NOT EXISTS "plants" (
    "id" text PRIMARY KEY NOT NULL,
    "nome" text NOT NULL,
    "azienda" text NOT NULL,
    "numero_stabilimento" integer NOT NULL DEFAULT 1,
    "sito" text,
    "endpoint" text,
    "plc_ip" text,
    "topology_json" jsonb,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS "idx_plants_azienda" ON "plants" ("azienda")`,
  `CREATE TABLE IF NOT EXISTS "weekly_reports" (
    "id" text PRIMARY KEY NOT NULL,
    "stabilimento_id" text NOT NULL,
    "stabilimento_nome" text NOT NULL,
    "azienda" text NOT NULL,
    "week_start_iso" text NOT NULL,
    "week_end_iso" text NOT NULL,
    "week_start_epoch" bigint NOT NULL,
    "week_end_epoch" bigint NOT NULL,
    "total_packets_analyzed" integer NOT NULL DEFAULT 0,
    "alerts_count" integer NOT NULL DEFAULT 0,
    "summaries_count" integer NOT NULL DEFAULT 0,
    "aggregates_json" jsonb NOT NULL,
    "recipients_json" jsonb NOT NULL,
    "pdf_hash_sha256" text NOT NULL,
    "pdf_base64" text,
    "email_sent" boolean NOT NULL DEFAULT false,
    "email_message_id" text,
    "email_error" text,
    "detailed_rows_deleted" integer NOT NULL DEFAULT 0,
    "synthetic_record_id" text,
    "created_at" timestamp DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS "idx_weekly_reports_plant_created" ON "weekly_reports" ("stabilimento_id", "created_at")`,
  `CREATE TABLE IF NOT EXISTS "plant_overrides" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" integer REFERENCES "users"("id") ON DELETE CASCADE,
    "owner_uid" text NOT NULL,
    "stabilimento_id" text NOT NULL,
    "source_label" text NOT NULL,
    "file_names" jsonb,
    "param_count" integer NOT NULL DEFAULT 0,
    "inputs_json" jsonb NOT NULL,
    "machine_overrides_json" jsonb,
    "created_at" timestamp DEFAULT now(),
    "updated_at" timestamp DEFAULT now()
  )`,
  `ALTER TABLE "plant_overrides" ADD COLUMN IF NOT EXISTS "machine_overrides_json" jsonb`,
];

/**
 * Lazily and idempotently creates required PostgreSQL tables on Neon the first time
 * a database query runs when DATABASE_URL is configured.
 */
export async function ensureDatabaseReady(): Promise<void> {
  if (!isNeonDatabaseActive()) {
    return;
  }

  if (!global._neonSchemaReadyPromise) {
    global._neonSchemaReadyPromise = (async () => {
      const pool = getNeonPool();
      for (const stmt of NEON_BOOTSTRAP_STATEMENTS) {
        await pool.query(stmt);
      }
    })().catch(err => {
      global._neonSchemaReadyPromise = undefined;
      console.error('Neon schema initialization error:', err instanceof Error ? err.message : 'unknown');
      throw new Error('Database initialization failed.');
    });
  }

  await global._neonSchemaReadyPromise;
}
