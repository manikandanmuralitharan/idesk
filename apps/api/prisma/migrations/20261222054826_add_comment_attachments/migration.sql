-- CreateTable
CREATE TABLE `comment_attachments` (
    `id` CHAR(36) NOT NULL,
    `commentId` CHAR(36) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(128) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `storageKey` VARCHAR(255) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `comment_attachments_commentId_idx`(`commentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `comment_attachments` ADD CONSTRAINT `comment_attachments_commentId_fkey` FOREIGN KEY (`commentId`) REFERENCES `request_comments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
