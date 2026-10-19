-- CreateTable
CREATE TABLE "launch_signup" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'android',
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "launch_signup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "launch_signup_email_key" ON "launch_signup"("email");
