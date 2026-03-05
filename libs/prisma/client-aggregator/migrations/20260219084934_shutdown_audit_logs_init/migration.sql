-- CreateTable
CREATE TABLE "shutdown_audit_logs" (
    "id" TEXT NOT NULL,
    "shutdown_id" UUID NOT NULL,
    "action" VARCHAR(30) NOT NULL,
    "actor_id" VARCHAR(255),
    "details" JSONB NOT NULL,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shutdown_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shutdown_affected_transactions" (
    "id" TEXT NOT NULL,
    "shutdown_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "round_id" UUID,
    "player_id" VARCHAR(255) NOT NULL,
    "merchant_id" UUID NOT NULL,
    "action" VARCHAR(20) NOT NULL,
    "amount" DECIMAL(18,8) NOT NULL,
    "currency" VARCHAR(10) NOT NULL,
    "status" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shutdown_affected_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shutdown_audit_logs_shutdown_id_idx" ON "shutdown_audit_logs"("shutdown_id");

-- CreateIndex
CREATE INDEX "shutdown_audit_logs_action_idx" ON "shutdown_audit_logs"("action");

-- CreateIndex
CREATE INDEX "shutdown_audit_logs_created_at_idx" ON "shutdown_audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "shutdown_affected_transactions_shutdown_id_idx" ON "shutdown_affected_transactions"("shutdown_id");

-- CreateIndex
CREATE INDEX "shutdown_affected_transactions_player_id_idx" ON "shutdown_affected_transactions"("player_id");

-- CreateIndex
CREATE INDEX "shutdown_affected_transactions_merchant_id_idx" ON "shutdown_affected_transactions"("merchant_id");
