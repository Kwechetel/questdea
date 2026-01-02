import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Validate DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error(
    "❌ DATABASE_URL is not set! Please add it to your .env file."
  );
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DATABASE_URL is required in production. Please add it to your environment variables."
    );
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    // Connection pool configuration
    // For Neon with PgBouncer, connection_limit is typically 1-10
    // We'll use a conservative limit to avoid timeouts
    // Note: These settings are applied via connection string parameters, not here
    // But we can add them for documentation
  });

// Handle connection errors gracefully (only add listener once)
if (!globalForPrisma.prisma) {
  // Increase max listeners to prevent warnings during development HMR
  prisma.$on("error" as never, (e: any) => {
    console.error("Prisma error:", e);
  });
  
  // Set max listeners to prevent warnings in development
  if (process.env.NODE_ENV === "development") {
    (prisma as any).setMaxListeners?.(20);
  }
}

// Add connection retry helper
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a connection error
      const isConnectionError =
        error?.code === "P1001" ||
        error?.code === "E57P01" ||
        error?.message?.includes("terminating connection") ||
        error?.message?.includes("Can't reach database server");
      
      if (isConnectionError && attempt < maxRetries) {
        const dbUrl = process.env.DATABASE_URL || "";
        const isDirectConnection = dbUrl.includes("ep-") && !dbUrl.includes("pooler") && !dbUrl.includes("pgbouncer");
        
        if (isDirectConnection && attempt === 1) {
          console.warn(`
⚠️  Database Connection Warning:
   You're using a direct Neon connection which may fail in serverless environments.
   Consider using a pooled connection string with ?pgbouncer=true
   Current connection: ${dbUrl.substring(0, 50)}...
          `);
        }
        
        console.warn(`Connection error (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2; // Exponential backoff
        continue;
      }
      
      // Provide helpful error message for connection failures
      if (isConnectionError && attempt === maxRetries) {
        const dbUrl = process.env.DATABASE_URL || "";
        const isDirectConnection = dbUrl.includes("ep-") && !dbUrl.includes("pooler") && !dbUrl.includes("pgbouncer");
        
        if (isDirectConnection) {
          console.error(`
❌ Database Connection Failed:
   Possible causes:
   1. Database is paused (Neon free tier auto-pauses after inactivity)
      → Go to Neon dashboard and resume the database
   2. Using direct connection instead of pooled
      → Update DATABASE_URL to use pooled connection (?pgbouncer=true)
   3. Network/firewall issues
      → Check your internet connection
   
   Current connection string: ${dbUrl.substring(0, 60)}...
   Expected format: postgresql://...@ep-xxx-pooler.us-east-1.aws.neon.tech:5432/dbname?pgbouncer=true
          `);
        }
      }
      
      throw error;
    }
  }
  
  throw lastError;
}

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

