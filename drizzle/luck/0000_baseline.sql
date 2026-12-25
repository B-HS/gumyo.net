CREATE TABLE `episodes` (
	`id` integer PRIMARY KEY NOT NULL,
	`draw_date` text,
	`is_drawn` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `lotto_results` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`episode_id` integer NOT NULL,
	`num1` integer NOT NULL,
	`num2` integer NOT NULL,
	`num3` integer NOT NULL,
	`num4` integer NOT NULL,
	`num5` integer NOT NULL,
	`num6` integer NOT NULL,
	`bonus_num` integer NOT NULL,
	`draw_date` text NOT NULL,
	`rank1_winners` integer NOT NULL,
	`rank1_prize` integer NOT NULL,
	`rank1_total_prize` integer NOT NULL,
	`rank2_winners` integer NOT NULL,
	`rank2_prize` integer NOT NULL,
	`rank2_total_prize` integer NOT NULL,
	`rank3_winners` integer NOT NULL,
	`rank3_prize` integer NOT NULL,
	`rank3_total_prize` integer NOT NULL,
	`rank4_winners` integer NOT NULL,
	`rank4_prize` integer NOT NULL,
	`rank4_total_prize` integer NOT NULL,
	`rank5_winners` integer NOT NULL,
	`rank5_prize` integer NOT NULL,
	`rank5_total_prize` integer NOT NULL,
	`total_sales` integer NOT NULL,
	`related_sales` integer NOT NULL,
	`win_type0` integer,
	`win_type1` integer,
	`win_type2` integer,
	`win_type3` integer,
	`total_winners` integer,
	`game_seq_no` integer,
	FOREIGN KEY (`episode_id`) REFERENCES `episodes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lotto_results_episode_id_unique` ON `lotto_results` (`episode_id`);