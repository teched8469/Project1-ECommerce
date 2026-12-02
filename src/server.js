import app from './app.js';
import { config } from './config/index.js';
import { prisma } from './config/prisma.js';

const server = app.listen(config.port, () => console.log(`✅ API running on http://localhost:${config.port}`));

const shutdown = async () => { server.close(); await prisma.$disconnect(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
