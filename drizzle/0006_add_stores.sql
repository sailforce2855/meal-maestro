CREATE TABLE "product_stores" (
	"user_id" uuid NOT NULL,
	"product_key" text NOT NULL,
	"store_id" text NOT NULL,
	CONSTRAINT "product_stores_user_id_product_key_pk" PRIMARY KEY("user_id","product_key")
);
--> statement-breakpoint
CREATE TABLE "store_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"stores" jsonb NOT NULL,
	"category_stores" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_stores" ADD CONSTRAINT "product_stores_user_id_user_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_preferences" ADD CONSTRAINT "store_preferences_user_id_user_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("id") ON DELETE cascade ON UPDATE no action;