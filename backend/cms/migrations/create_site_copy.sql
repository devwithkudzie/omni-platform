-- Migration: website copy edited in the CMS "Site Copy" editor.
-- The API also creates these tables itself the first time copy is saved
-- (OmniContact\Controllers\CopyController), so running this by hand is optional.
USE omnicontact_website;

CREATE TABLE IF NOT EXISTS site_copy (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    copy_key CHAR(40) NOT NULL,
    page_id VARCHAR(191) NOT NULL,
    path VARCHAR(255) NOT NULL,
    text MEDIUMTEXT NOT NULL,
    original MEDIUMTEXT NOT NULL,
    updated_by INT UNSIGNED NULL,
    updated_at DATETIME NOT NULL,
    UNIQUE KEY uniq_copy_key (copy_key),
    INDEX idx_page_id (page_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS site_copy_history (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    page_id VARCHAR(191) NOT NULL,
    path VARCHAR(255) NOT NULL,
    old_text MEDIUMTEXT NULL,
    new_text MEDIUMTEXT NULL,
    admin_id INT UNSIGNED NULL,
    changed_at DATETIME NOT NULL,
    INDEX idx_page_path (page_id, path(100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
