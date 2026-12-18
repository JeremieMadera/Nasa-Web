import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

/** One client (one connection pool) per process. */
export const prisma = new PrismaClient({ adapter });
