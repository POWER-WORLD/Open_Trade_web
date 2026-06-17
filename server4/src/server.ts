import './config/initEnv';
import express from 'express';
import cors from 'cors';
import { connectMongoDB, connectWorkforceMongoDB, connectSellerMongoDB } from './database/mongodb';
import adminRoutes from './routes/adminRoutes';
import workforceRoutes from './routes/workforceRoutes';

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
  await connectWorkforceMongoDB();
  await connectSellerMongoDB();
  
  app.listen(PORT, () => {
    console.log(`🚀 Admin Server started on port ${PORT}`);
  });
};

startServer();

