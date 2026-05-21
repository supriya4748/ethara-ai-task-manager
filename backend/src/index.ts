import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middlewares/error';
import authRoutes from './routes/authRoutes';
import projectRoutes from './routes/projectRoutes';
import taskRoutes from './routes/taskRoutes';
import dashboardRoutes from './routes/dashboardRoutes';

// Load environment variables
dotenv.config();

// Critical environment validation
const requiredEnv = ['DATABASE_URL', 'JWT_SECRET'];
requiredEnv.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.error(`\n❌ CRITICAL CONFIGURATION ERROR: ${envVar} is not defined!`);
    console.error(`The server cannot start without a valid ${envVar}. Exiting...\n`);
    process.exit(1);
  }
});

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Register Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Server Scaffolding Health Check
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'Ethara AI Team Task Manager API Server is running smoothly!',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Root Error Catch-all Middleware
app.use(errorHandler);

// Launch Express Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`🚀 Server launched successfully on http://localhost:${PORT}`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Allowed Origin: ${allowedOrigin}`);
  console.log(`==================================================`);
});

export default app;
