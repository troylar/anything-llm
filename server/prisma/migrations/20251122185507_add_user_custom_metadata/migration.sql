-- AlterTable
ALTER TABLE "users" ADD COLUMN "metadata" TEXT;

-- CreateTable
CREATE TABLE "user_custom_field_definitions" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fieldName" TEXT NOT NULL,
    "displayLabel" TEXT NOT NULL,
    "fieldType" TEXT NOT NULL,
    "options" TEXT,
    "defaultValue" TEXT,
    "maxCharLimit" INTEGER,
    "isAdminOnly" BOOLEAN NOT NULL DEFAULT false,
    "isInstanceWide" BOOLEAN NOT NULL DEFAULT true,
    "workspaceId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_custom_field_definitions_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "user_custom_field_definitions_fieldName_key" ON "user_custom_field_definitions"("fieldName");

-- CreateIndex
CREATE INDEX "user_custom_field_definitions_workspaceId_idx" ON "user_custom_field_definitions"("workspaceId");
