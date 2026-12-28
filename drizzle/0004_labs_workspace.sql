CREATE TABLE "labs_collection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "labs_collection_song" (
	"user_id" text NOT NULL,
	"collection_id" uuid NOT NULL,
	"song_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "labs_collection_song_collection_id_song_id_pk" PRIMARY KEY("collection_id","song_id")
);
--> statement-breakpoint
CREATE TABLE "labs_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"date" date,
	"venue" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "labs_event_song" (
	"user_id" text NOT NULL,
	"event_id" uuid NOT NULL,
	"song_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "labs_event_song_event_id_song_id_pk" PRIMARY KEY("event_id","song_id")
);
--> statement-breakpoint
CREATE TABLE "labs_note" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"song_id" uuid,
	"pinned" boolean DEFAULT false NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "labs_song" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"language" text NOT NULL,
	"lyrics" text DEFAULT '' NOT NULL,
	"singer" text DEFAULT '' NOT NULL,
	"raag" text DEFAULT '' NOT NULL,
	"taal" text DEFAULT '' NOT NULL,
	"tempo" integer,
	"scale" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "labs_song_language" CHECK ("labs_song"."language" in ('Gujarati','Hindi','English','Other')),
	CONSTRAINT "labs_song_tempo" CHECK ("labs_song"."tempo" is null or "labs_song"."tempo" between 20 and 300)
);
--> statement-breakpoint
CREATE TABLE "labs_workspace" (
	"user_id" text PRIMARY KEY NOT NULL,
	"seeded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "labs_collection_id_user_idx" ON "labs_collection" USING btree ("id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "labs_event_id_user_idx" ON "labs_event" USING btree ("id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "labs_song_id_user_idx" ON "labs_song" USING btree ("id","user_id");--> statement-breakpoint
ALTER TABLE "labs_collection" ADD CONSTRAINT "labs_collection_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_collection_song" ADD CONSTRAINT "labs_collection_song_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_collection_song" ADD CONSTRAINT "labs_collection_song_collection_id_user_id_labs_collection_id_user_id_fk" FOREIGN KEY ("collection_id","user_id") REFERENCES "public"."labs_collection"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_collection_song" ADD CONSTRAINT "labs_collection_song_song_id_user_id_labs_song_id_user_id_fk" FOREIGN KEY ("song_id","user_id") REFERENCES "public"."labs_song"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_event" ADD CONSTRAINT "labs_event_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_event_song" ADD CONSTRAINT "labs_event_song_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_event_song" ADD CONSTRAINT "labs_event_song_event_id_user_id_labs_event_id_user_id_fk" FOREIGN KEY ("event_id","user_id") REFERENCES "public"."labs_event"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_event_song" ADD CONSTRAINT "labs_event_song_song_id_user_id_labs_song_id_user_id_fk" FOREIGN KEY ("song_id","user_id") REFERENCES "public"."labs_song"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_note" ADD CONSTRAINT "labs_note_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_note" ADD CONSTRAINT "labs_note_song_id_user_id_labs_song_id_user_id_fk" FOREIGN KEY ("song_id","user_id") REFERENCES "public"."labs_song"("id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_song" ADD CONSTRAINT "labs_song_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labs_workspace" ADD CONSTRAINT "labs_workspace_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "labs_collection_user_idx" ON "labs_collection" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "labs_event_user_idx" ON "labs_event" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "labs_note_user_idx" ON "labs_note" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "labs_song_user_idx" ON "labs_song" USING btree ("user_id");