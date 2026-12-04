/*
  Warnings:

  - You are about to drop the `Amenity` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `HotelAmenity` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RoomAmenity` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "HotelAmenity" DROP CONSTRAINT "HotelAmenity_amenityId_fkey";

-- DropForeignKey
ALTER TABLE "HotelAmenity" DROP CONSTRAINT "HotelAmenity_hotelId_fkey";

-- DropForeignKey
ALTER TABLE "RoomAmenity" DROP CONSTRAINT "RoomAmenity_amenityId_fkey";

-- DropForeignKey
ALTER TABLE "RoomAmenity" DROP CONSTRAINT "RoomAmenity_roomId_fkey";

-- AlterTable
ALTER TABLE "Hotel" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropTable
DROP TABLE "Amenity";

-- DropTable
DROP TABLE "HotelAmenity";

-- DropTable
DROP TABLE "RoomAmenity";
