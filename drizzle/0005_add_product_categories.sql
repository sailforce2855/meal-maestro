CREATE TABLE "product_categories" (
	"user_id" uuid NOT NULL,
	"product_key" text NOT NULL,
	"category" text NOT NULL,
	CONSTRAINT "product_categories_user_id_product_key_pk" PRIMARY KEY("user_id","product_key")
);
--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_user_id_user_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_profiles"("id") ON DELETE cascade ON UPDATE no action;