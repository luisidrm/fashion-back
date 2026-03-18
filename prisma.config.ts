import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Port 5432 (Session Mode) avoids the 'prepared statement' error during migration
    url: process.env.DATABASE_URL, 
  },
});
