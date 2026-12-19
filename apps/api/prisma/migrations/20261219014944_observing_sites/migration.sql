-- CreateTable
CREATE TABLE "ObservingSite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "timeZone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ObservingSite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ObservingSite_userId_createdAt_idx" ON "ObservingSite"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ObservingSite_userId_lat_lon_key" ON "ObservingSite"("userId", "lat", "lon");

-- AddForeignKey
ALTER TABLE "ObservingSite" ADD CONSTRAINT "ObservingSite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
