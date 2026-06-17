import { PrismaClient } from '@prisma/client';

const workforceDatabaseUrl = (process.env.DELIVERY_NEON_DATABASE_URL || process.env.WORKFORCE_DATABASE_URL)?.trim();

const prisma = new PrismaClient(
	workforceDatabaseUrl
		? {
				datasources: {
					db: {
						url: workforceDatabaseUrl,
					},
				},
			}
		: undefined,
);

export default prisma;
