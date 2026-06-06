CREATE DATABASE IF NOT EXISTS sn_knowledge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sn_knowledge;

CREATE TABLE IF NOT EXISTS records (
  id           VARCHAR(36)  PRIMARY KEY,
  target_type  ENUM('logic','form','ux') NOT NULL DEFAULT 'logic',
  tables       JSON,
  view_name    VARCHAR(255) DEFAULT '',
  screen_path  VARCHAR(255) DEFAULT '',
  script_type  VARCHAR(100) DEFAULT '',
  title        VARCHAR(500) NOT NULL,
  why          TEXT NOT NULL,
  rejected     JSON,
  note         TEXT,
  update_set   VARCHAR(255) DEFAULT '',
  impact       ENUM('high','low') NOT NULL DEFAULT 'low',
  date         DATE,
  status       ENUM('draft','confirmed') NOT NULL DEFAULT 'confirmed',
  sn_sys_id    VARCHAR(32)  DEFAULT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
