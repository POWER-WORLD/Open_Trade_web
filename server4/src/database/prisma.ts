import { PrismaClient } from '@prisma/client';

const workforceDatabaseUrl = process.env.WORKFORCE_DATABASE_URL?.trim();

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
