-- CreateTable
CREATE TABLE `category` (
    `cid` INTEGER NOT NULL,
    `name` VARCHAR(64) NOT NULL,
    `parent_id` INTEGER NULL,

    INDEX `category_parent_id_idx`(`parent_id`),
    PRIMARY KEY (`cid`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `broadcast` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `source_id` VARCHAR(64) NOT NULL,
    `type` ENUM('LIVE', 'HOME_SHOPPING') NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `platform_id` VARCHAR(32) NOT NULL,
    `platform_name` VARCHAR(64) NULL,
    `category_cid` INTEGER NULL,
    `started_at` DATETIME(3) NOT NULL,
    `started_at_raw` VARCHAR(16) NOT NULL,
    `ended_at` DATETIME(3) NULL,
    `view_count` BIGINT NULL,
    `sales_count` BIGINT NULL,
    `sales_amount` BIGINT NULL,
    `product_count` INTEGER NOT NULL,
    `rank_no` INTEGER NOT NULL,
    `collected_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `broadcast_source_id_key`(`source_id`),
    INDEX `broadcast_type_rank_no_idx`(`type`, `rank_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `category` ADD CONSTRAINT `category_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `category`(`cid`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `broadcast` ADD CONSTRAINT `broadcast_category_cid_fkey` FOREIGN KEY (`category_cid`) REFERENCES `category`(`cid`) ON DELETE SET NULL ON UPDATE CASCADE;
