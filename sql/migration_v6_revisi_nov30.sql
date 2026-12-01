-- =======================================================================
-- MIGRATION SCRIPT: REVISI FITUR SALES, ADMIN, SUPERVISOR & OWNER (V6)
-- Tanggal: 2026-11-30
-- Kompatibel: MySQL 5.7, MySQL 8.0, MariaDB 10.x, cPanel phpMyAdmin
-- =======================================================================

-- -----------------------------------------------------------------------
-- 1. MODIFIKASI TABEL users: Penetapan Cabang Kota Per Akun Admin/Sales/SPV
-- Agar setiap akun Admin cabang kota memiliki data sales & transaksi terpisah
-- (tidak mirroring), sementara seluruh cabang terhubung ke akun Owner.
-- -----------------------------------------------------------------------
ALTER TABLE `users`
  ADD COLUMN `branch_city` VARCHAR(100) NULL DEFAULT NULL AFTER `vehicle_number`;

-- -----------------------------------------------------------------------
-- 2. TABEL BARU: management_targets (Target Bulanan Supervisor & Admin dari Owner)
-- Owner dapat memberikan target bulanan ke Supervisor dan Admin,
-- dan Supervisor/Admin dapat melihat target bulanan masing-masing.
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `management_targets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `month` VARCHAR(7) NOT NULL,
  `target_rupiah` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `target_pack` INT NOT NULL DEFAULT 0,
  `notes` VARCHAR(255) NULL,
  `created_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_mgmt_user_month` (`user_id`, `month`),
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------
-- 3. PENGATURAN FITUR PER ROLE (company_settings: role_feature_flags)
-- Owner dapat mengaktifkan / menonaktifkan fitur menu yang muncul
-- pada akun Sales, Supervisor, dan Admin.
-- -----------------------------------------------------------------------
INSERT IGNORE INTO `company_settings` (`setting_key`, `setting_value`)
VALUES (
  'role_feature_flags',
  '{"sales":{"attendance":true,"routes":true,"customers":true,"orders":true,"van_stock":true,"promos":true,"allowances":true,"targets":true},"supervisor":{"dashboard":true,"targets":true,"tracking":true,"routes":true,"orders":true,"reports":true,"customers":true,"promotions":true,"attendance":true,"users":true},"admin":{"dashboard":true,"deposits":true,"targets":true,"tracking":true,"routes":true,"orders":true,"allowances":true,"reports":true,"accounting":true,"customers":true,"products":true,"van_stocks":true,"promotions":true,"attendance":true,"users":true}}'
);

-- =======================================================================
-- MIGRATION V6 SELESAI
-- =======================================================================
