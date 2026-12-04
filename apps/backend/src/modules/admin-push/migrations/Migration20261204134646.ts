import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261204134646 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "admin_push_device" drop constraint if exists "admin_push_device_token_unique";`);
    this.addSql(`create table if not exists "admin_push_device" ("id" text not null, "user_id" text not null, "token" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "admin_push_device_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_admin_push_device_user_id" ON "admin_push_device" ("user_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_admin_push_device_deleted_at" ON "admin_push_device" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_admin_push_device_token_unique" ON "admin_push_device" ("token") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "admin_push_device" cascade;`);
  }

}
