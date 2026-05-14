import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB } from './database/mongodb';
import adminRoutes from './routes/adminRoutes';
import workforceRoutes from './routes/workforceRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5004;

app.use(cors());
app.use(express.json());

app.use('/admin', adminRoutes);
app.use('/admin', workforceRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'Admin Server is running' });
});

const startServer = async () => {
  await connectMongoDB();
  // Prisma connects automatically on first query or can be explicitly connected:
  // await prisma.$connect();
  
  app.listen(PORT, () => {
    console.log(`🚀 Admin Server started on port ${PORT}`);
  });
};

startServer();
