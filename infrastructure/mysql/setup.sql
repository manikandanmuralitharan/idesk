-- Native MySQL 8.0 Setup for Service Request Tracker (iDesk)
-- Run as a MySQL privileged user (e.g., mysql -u root -p < infrastructure/mysql/setup.sql)

CREATE DATABASE IF NOT EXISTS service_request_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS service_request_tracker_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'service_tracker'@'localhost' IDENTIFIED BY 'change-this-password';

GRANT ALL PRIVILEGES ON service_request_tracker.* TO 'service_tracker'@'localhost';
GRANT ALL PRIVILEGES ON service_request_tracker_test.* TO 'service_tracker'@'localhost';
GRANT CREATE, DROP, ALTER, INDEX, REFERENCES ON *.* TO 'service_tracker'@'localhost';
FLUSH PRIVILEGES;
