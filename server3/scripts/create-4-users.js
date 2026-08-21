const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PG_URL = process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL;
const MONGO_URL = process.env.DELIVERY_MONGO_DATABASE_URL;
const MONGO_DB_NAME = process.env.DELIVERY_MONGO_DATABASE_NAME || 'opentrade_workforce_db';

if (!PG_URL) {
  console.error('DELIVERY_NEON_DATABASE_URL is missing in server3/.env');
  process.exit(1);
}

const usersToCreate = [
  {
    type: 'delivery',
    role: 'delivery_person',
    agentId: 'DA-2026-0001',
    name: 'Alex Rivera',
    email: 'alex.rivera@delivery.opentrade.com',
    phone: '9876543210',
    password: 'DeliveryUser@123',
    city: 'Mumbai',
    vehicleType: 'bike',
  },
  {
    type: 'delivery',
    role: 'delivery_person',
    agentId: 'DA-2026-0002',
    name: 'David Miller',
    email: 'david.miller@delivery.opentrade.com',
    phone: '9876543211',
    password: 'DeliveryUser@456',
    city: 'Delhi',
    vehicleType: 'scooter',
  },
  {
    type: 'service',
    role: 'service_operator',
    operatorId: 'OP-2026-0001',
    name: 'Sophia Chen',
    email: 'sophia.chen@service.opentrade.com',
    phone: '9876543212',
    password: 'ServiceUser@123',
    city: 'Bangalore',
    serviceCategories: ['Electrical Repair', 'Appliance Service'],
  },
  {
    type: 'service',
    role: 'service_operator',
    operatorId: 'OP-2026-0002',
    name: 'Marcus Vance',
    email: 'marcus.vance@service.opentrade.com',
    phone: '9876543213',
    password: 'ServiceUser@456',
    city: 'Hyderabad',
    serviceCategories: ['Plumbing', 'HVAC Maintenance'],
  },
];

async function run() {
  const pgPool = new Pool({ connectionString: PG_URL });
  let mongoClient;

  try {
    console.log('Connecting to PostgreSQL and MongoDB...');
    const pgClient = await pgPool.connect();

    if (MONGO_URL) {
      mongoClient = new MongoClient(MONGO_URL);
      await mongoClient.connect();
    }
    const mongoDb = mongoClient ? mongoClient.db(MONGO_DB_NAME) : null;

    console.log('Seeding 4 workforce users into databases...');

    for (const u of usersToCreate) {
      const passwordHash = await bcrypt.hash(u.password, 10);
      const now = new Date().toISOString();

      if (u.type === 'delivery') {
        // Upsert Postgres
        await pgClient.query(
          `INSERT INTO delivery_agents (id, agent_id, name, email, phone, password_hash, status, created_at)
           VALUES ($1, $1, $2, $3, $4, $5, 'active', NOW())
           ON CONFLICT (id)
           DO UPDATE SET name = EXCLUDED.name,
                         email = EXCLUDED.email,
                         phone = EXCLUDED.phone,
                         password_hash = EXCLUDED.password_hash,
                         status = 'active'`,
          [u.agentId, u.name, u.email, u.phone, passwordHash]
        );

        // Upsert Mongo
        if (mongoDb) {
          await mongoDb.collection('delivery_agents').updateOne(
            { $or: [{ employeeId: u.agentId }, { agentId: u.agentId }, { email: u.email }] },
            {
              $set: {
                employeeId: u.agentId,
                agentId: u.agentId,
                fullName: u.name,
                name: u.name,
                email: u.email,
                phone: u.phone,
                passwordHash: passwordHash,
                hashedPassword: passwordHash,
                password: passwordHash,
                status: 'active',
                city: u.city,
                vehicleType: u.vehicleType,
                updatedAt: now,
              },
              $setOnInsert: { createdAt: now }
            },
            { upsert: true }
          );
        }
      } else {
        // Service Operator
        await pgClient.query(
          `INSERT INTO service_operators (id, operator_id, name, email, phone, password_hash, status, created_at)
           VALUES ($1, $1, $2, $3, $4, $5, 'active', NOW())
           ON CONFLICT (id)
           DO UPDATE SET name = EXCLUDED.name,
                         email = EXCLUDED.email,
                         phone = EXCLUDED.phone,
                         password_hash = EXCLUDED.password_hash,
                         status = 'active'`,
          [u.operatorId, u.name, u.email, u.phone, passwordHash]
        );

        if (mongoDb) {
          await mongoDb.collection('service_executors').updateOne(
            { $or: [{ employeeId: u.operatorId }, { operatorId: u.operatorId }, { email: u.email }] },
            {
              $set: {
                employeeId: u.operatorId,
                operatorId: u.operatorId,
                fullName: u.name,
                name: u.name,
                email: u.email,
                phone: u.phone,
                passwordHash: passwordHash,
                hashedPassword: passwordHash,
                password: passwordHash,
                status: 'active',
                city: u.city,
                serviceCategories: u.serviceCategories,
                updatedAt: now,
              },
              $setOnInsert: { createdAt: now }
            },
            { upsert: true }
          );
        }
      }
    }

    pgClient.release();
    if (mongoClient) await mongoClient.close();
    await pgPool.end();

    console.log('\n======================================================');
    console.log('SUCCESSFULLY CREATED 4 WORKFORCE USERS:');
    console.log('======================================================\n');
    usersToCreate.forEach((u, i) => {
      console.log(`[USER ${i + 1}] Role: ${u.role}`);
      console.log(`  Name:        ${u.name}`);
      console.log(`  Employee ID: ${u.agentId || u.operatorId}`);
      console.log(`  Email:       ${u.email}`);
      console.log(`  Password:    ${u.password}`);
      console.log(`  Status:      active`);
      console.log('------------------------------------------------------');
    });

  } catch (err) {
    console.error('Failed to create users:', err);
    process.exit(1);
  }
}

run();
