-- CreateTable
CREATE TABLE "SchemaMeta" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchemaMeta_pkey" PRIMARY KEY ("id")
);

-- InsertRow
INSERT INTO "SchemaMeta" ("id", "updatedAt") VALUES (1, CURRENT_TIMESTAMP);
