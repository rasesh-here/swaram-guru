ALTER TABLE "practice_attempt" DROP CONSTRAINT "attempt_exercise";--> statement-breakpoint
ALTER TABLE "practice_profile" DROP CONSTRAINT "profile_exercise";--> statement-breakpoint
ALTER TABLE "practice_profile" ADD COLUMN "tutor_voice" text DEFAULT 'female' NOT NULL;--> statement-breakpoint
ALTER TABLE "practice_attempt" ADD CONSTRAINT "attempt_exercise" CHECK ("practice_attempt"."exercise_id" in ('hold-sa','steady-sa','tap-pulse','sargam','palta'));--> statement-breakpoint
ALTER TABLE "practice_profile" ADD CONSTRAINT "profile_tutor_voice" CHECK ("practice_profile"."tutor_voice" in ('female','male'));--> statement-breakpoint
ALTER TABLE "practice_profile" ADD CONSTRAINT "profile_exercise" CHECK ("practice_profile"."exercise" in ('hold-sa','steady-sa','tap-pulse','sargam','palta'));
--> statement-breakpoint
UPDATE "practice_profile" SET "exercise"='sargam', "completed"=false, "passing_attempts"=0 WHERE "exercise"='tap-pulse' AND "completed"=true;
