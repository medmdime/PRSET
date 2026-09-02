CREATE TABLE `body_measurements` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`value` real NOT NULL,
	`measured_at` integer NOT NULL,
	`note` text,
	`photo_uri` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `measurements_kind_date_idx` ON `body_measurements` (`kind`,`measured_at`);--> statement-breakpoint
CREATE TABLE `exercise_prefs` (
	`exercise_id` text PRIMARY KEY NOT NULL,
	`note` text,
	`rest_seconds` integer,
	`bar_kg` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_en` text,
	`measure_type` text NOT NULL,
	`primary_muscle` text NOT NULL,
	`secondary_muscles` text DEFAULT '[]' NOT NULL,
	`equipment` text NOT NULL,
	`bar_kg` real,
	`media_uri` text,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `folders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `imports` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`file_name` text,
	`workout_count` integer DEFAULT 0 NOT NULL,
	`set_count` integer DEFAULT 0 NOT NULL,
	`mappings` text DEFAULT '{}' NOT NULL,
	`imported_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `personal_records` (
	`id` text PRIMARY KEY NOT NULL,
	`exercise_id` text NOT NULL,
	`kind` text NOT NULL,
	`weight_kg` real,
	`value` real NOT NULL,
	`previous_value` real,
	`workout_id` text NOT NULL,
	`workout_set_id` text,
	`achieved_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `pr_exercise_idx` ON `personal_records` (`exercise_id`,`kind`);--> statement-breakpoint
CREATE INDEX `pr_achieved_idx` ON `personal_records` (`achieved_at`);--> statement-breakpoint
CREATE TABLE `progress_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`uri` text NOT NULL,
	`drive_file_id` text,
	`taken_at` integer NOT NULL,
	`pose` text NOT NULL,
	`weight_kg` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `progress_photos_date_idx` ON `progress_photos` (`taken_at`);--> statement-breakpoint
CREATE TABLE `routine_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`superset_group` integer,
	`rest_seconds` integer,
	`note` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `routine_exercises_routine_idx` ON `routine_exercises` (`routine_id`);--> statement-breakpoint
CREATE TABLE `routine_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`set_type` text DEFAULT 'N' NOT NULL,
	`target_reps_min` integer,
	`target_reps_max` integer,
	`target_weight_kg` real,
	`target_rpe` real,
	`target_duration_s` integer,
	`target_distance_m` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `routine_sets_re_idx` ON `routine_sets` (`routine_exercise_id`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`note` text,
	`folder_id` text,
	`position` integer DEFAULT 0 NOT NULL,
	`last_used_at` integer,
	`archived_at` integer,
	`source_program_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `routines_folder_idx` ON `routines` (`folder_id`);--> statement-breakpoint
CREATE TABLE `workout_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`superset_group` integer,
	`note` text,
	`rest_seconds` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workout_exercises_workout_idx` ON `workout_exercises` (`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_exercises_exercise_idx` ON `workout_exercises` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `workout_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_id` text NOT NULL,
	`uri` text NOT NULL,
	`drive_file_id` text,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workout_photos_workout_idx` ON `workout_photos` (`workout_id`);--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`set_type` text DEFAULT 'N' NOT NULL,
	`weight_kg` real,
	`reps` integer,
	`duration_s` integer,
	`distance_m` real,
	`rpe` real,
	`completed` integer DEFAULT false NOT NULL,
	`completed_at` integer,
	`pr_flags` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workout_sets_we_idx` ON `workout_sets` (`workout_exercise_id`);--> statement-breakpoint
CREATE TABLE `workouts` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`status` text DEFAULT 'active' NOT NULL,
	`routine_id` text,
	`visibility` text DEFAULT 'private' NOT NULL,
	`volume_kg` real DEFAULT 0 NOT NULL,
	`set_count` integer DEFAULT 0 NOT NULL,
	`pr_count` integer DEFAULT 0 NOT NULL,
	`strava_activity_id` integer,
	`strava_state` text DEFAULT 'none' NOT NULL,
	`strava_attempts` integer DEFAULT 0 NOT NULL,
	`strava_next_attempt_at` integer,
	`import_source` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`device_id` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workouts_started_idx` ON `workouts` (`started_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `workouts_one_active_idx` ON `workouts` (`status`) WHERE status = 'active' AND deleted_at IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `workouts_strava_idx` ON `workouts` (`strava_activity_id`) WHERE strava_activity_id IS NOT NULL;