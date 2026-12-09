CREATE DATABASE IF NOT EXISTS badgemanagement_api;
USE badgemanagement_api;

-- Omgekeerde volgorde zodat foreign keys nooit blokkeren bij heropbouw
DROP TABLE IF EXISTS incident_reports;
DROP TABLE IF EXISTS badgeowner_access;
DROP TABLE IF EXISTS badgeowners;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS server_rooms;
DROP TABLE IF EXISTS halls;
DROP TABLE IF EXISTS datacenters;
DROP TABLE IF EXISTS companies;

CREATE TABLE companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  vat_number VARCHAR(50) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE datacenters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE halls (
  id INT AUTO_INCREMENT PRIMARY KEY,
  datacenter_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (datacenter_id, name),
  FOREIGN KEY (datacenter_id) REFERENCES datacenters(id) ON DELETE RESTRICT
);

CREATE TABLE server_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hall_id INT NOT NULL,
  company_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE (hall_id, name),
  UNIQUE (id, company_id),   -- nodig voor samengestelde FK vanuit badgeowner_access
  FOREIGN KEY (hall_id) REFERENCES halls(id) ON DELETE RESTRICT,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'noc_admin', 'security', 'client', 'badgeowner') NOT NULL,
  company_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  CHECK (role <> 'client' OR company_id IS NOT NULL)
);

CREATE TABLE badgeowners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL UNIQUE,
  company_id INT NOT NULL,
  created_by INT NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  badge_number CHAR(36) NOT NULL UNIQUE,   -- automatisch gegenereerde UUID v4 sleutel
  badge_type ENUM('langdurig', 'tijdelijk') NOT NULL,
  valid_from DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  valid_until DATETIME NULL,
  status ENUM('actief', 'geblokkeerd', 'ingetrokken') NOT NULL DEFAULT 'actief',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (id, company_id),   -- nodig voor samengestelde FK vanuit badgeowner_access
  CHECK (badge_type = 'langdurig' OR valid_until IS NOT NULL),
  CHECK (valid_until IS NULL OR valid_until > valid_from),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- Samengestelde foreign keys garanderen op databankniveau dat toegang enkel binnen hetzelfde bedrijf kan
CREATE TABLE badgeowner_access (
  badgeowner_id INT NOT NULL,
  server_room_id INT NOT NULL,
  company_id INT NOT NULL,
  granted_by INT NOT NULL,
  granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (badgeowner_id, server_room_id),
  FOREIGN KEY (badgeowner_id, company_id) REFERENCES badgeowners(id, company_id) ON DELETE CASCADE,
  FOREIGN KEY (server_room_id, company_id) REFERENCES server_rooms(id, company_id) ON DELETE CASCADE,
  FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE incident_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  badgeowner_id INT NOT NULL,
  reported_by INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  status ENUM('open', 'afgehandeld') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (badgeowner_id) REFERENCES badgeowners(id) ON DELETE CASCADE,
  FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- Testdata zonder wachtwoorden; gebruikers en wachtwoorden zitten in seed.js
INSERT INTO companies (id, name, vat_number) VALUES
  (1, 'CloudCore NV', 'BE0123456789'),
  (2, 'DataShield BV', 'BE0987654321');

INSERT INTO datacenters (id, name, address) VALUES
  (1, 'DC Brussel-Noord', 'Industrielaan 42, 1070 Brussel'),
  (2, 'DC Antwerpen-Zuid', 'Havenweg 15, 2000 Antwerpen');

INSERT INTO halls (id, datacenter_id, name) VALUES
  (1, 1, 'Zaal A'),
  (2, 1, 'Zaal B'),
  (3, 2, 'Zaal C');

INSERT INTO server_rooms (id, hall_id, company_id, name) VALUES
  (1, 1, 1, 'SR-A1'),
  (2, 1, 2, 'SR-A2'),
  (3, 2, 1, 'SR-B1'),
  (4, 3, 1, 'SR-C1'),
  (5, 3, 2, 'SR-C2');
