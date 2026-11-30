-- SolarShineX MySQL Database Schema
-- Run this in phpMyAdmin or MySQL client if you ever need to recreate or check tables

CREATE DATABASE IF NOT EXISTS `solarshinex` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `solarshinex`;

-- 1. Users Table (Customer, Technician, Admin)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NULL,
  `phone` VARCHAR(30) UNIQUE NOT NULL,
  `role` ENUM('CUSTOMER', 'TECHNICIAN', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. OTPs Table (Tracks Real 4-Digit OTPs, Resend count, Expiry, Attempts)
CREATE TABLE IF NOT EXISTS `otps` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `phone` VARCHAR(30) NOT NULL,
  `otp` VARCHAR(10) NOT NULL,
  `resend_count` INT NOT NULL DEFAULT 0,
  `attempts` INT NOT NULL DEFAULT 0,
  `max_attempts` INT NOT NULL DEFAULT 5,
  `is_used` TINYINT(1) NOT NULL DEFAULT 0,
  `expires_at` DATETIME(3) NOT NULL,
  `ip` VARCHAR(100) NULL,
  `user_agent` TEXT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_otps_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Solar Plants Table
CREATE TABLE IF NOT EXISTS `solar_plants` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `plantName` VARCHAR(255) NOT NULL,
  `capacityKw` DOUBLE NOT NULL,
  `panelCount` INT NULL,
  `structureType` ENUM('RESIDENTIAL_ROOFTOP', 'COMMERCIAL_RCC_ROOF', 'INDUSTRIAL_TIN_SHED', 'GROUND_MOUNTED_FARM') NOT NULL DEFAULT 'RESIDENTIAL_ROOFTOP',
  `address` VARCHAR(255) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `pincode` VARCHAR(20) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `idx_solar_plants_userId` (`userId`),
  CONSTRAINT `fk_solar_plants_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bookings Table
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `bookingNumber` VARCHAR(100) UNIQUE NOT NULL,
  `customerId` INT NULL,
  `plantId` INT NULL,
  `customerName` VARCHAR(255) NOT NULL,
  `customerPhone` VARCHAR(30) NOT NULL,
  `customerEmail` VARCHAR(255) NULL,
  `serviceAddress` TEXT NOT NULL,
  `plantCapacityKw` DOUBLE NOT NULL,
  `serviceType` ENUM('ONE_TIME_CLEANING', 'AMC_MONTHLY', 'AMC_QUARTERLY', 'DEEP_ROBOTIC_CLEANING', 'INSPECTION_HEALTH_CHECK') NOT NULL DEFAULT 'ONE_TIME_CLEANING',
  `status` ENUM('PENDING', 'CONFIRMED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  `paymentStatus` ENUM('PENDING', 'PAID', 'PARTIAL', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `scheduledDate` DATETIME(3) NOT NULL,
  `scheduledTimeSlot` VARCHAR(100) NULL,
  `estimatedPrice` DOUBLE NOT NULL,
  `finalPrice` DOUBLE NULL,
  `assignedTechnicianId` INT NULL,
  `notes` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `idx_bookings_customerId` (`customerId`),
  INDEX `idx_bookings_assignedTechnicianId` (`assignedTechnicianId`),
  INDEX `idx_bookings_plantId` (`plantId`),
  CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customerId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_bookings_technician` FOREIGN KEY (`assignedTechnicianId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_bookings_plant` FOREIGN KEY (`plantId`) REFERENCES `solar_plants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
