import { Migration } from "@medusajs/framework/mikro-orm/migrations";

/** Shared condition scale: adds `very_good` and renames `played` to `poor`. */
export class Migration20261224210000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "card_sale_item" drop constraint if exists "card_sale_item_condition_check";`);
    this.addSql(`update "card_sale_item" set "condition" = 'poor' where "condition" = 'played';`);
    this.addSql(`alter table if exists "card_sale_item" add constraint "card_sale_item_condition_check" check ("condition" in ('mint', 'near_mint', 'excellent', 'very_good', 'good', 'poor'));`);
  }

  // The old scale has no "very good", so those rows fall back to "good".
  override async down(): Promise<void> {
    this.addSql(`alter table if exists "card_sale_item" drop constraint if exists "card_sale_item_condition_check";`);
    this.addSql(`update "card_sale_item" set "condition" = case "condition" when 'poor' then 'played' else 'good' end where "condition" in ('poor', 'very_good');`);
    this.addSql(`alter table if exists "card_sale_item" add constraint "card_sale_item_condition_check" check ("condition" in ('mint', 'near_mint', 'excellent', 'good', 'played'));`);
  }

}
