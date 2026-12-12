import { createExpiryQueue, startExpiryWorker } from './contractExpiryJob';
import { env } from '../config/env';

async function bootstrapWorker() {
  const queue = createExpiryQueue();
  startExpiryWorker();

  // Repeatable daily job at 08:00 AM Asia/Kolkata
  await queue.add(
    'daily-expiry-sweep',
    {},
    {
      repeat: {
        pattern: '0 8 * * *',
        tz: env.timezone,
      },
      jobId: 'daily-expiry-sweep-cron',
    }
  );

  console.log(`[Worker] BullMQ expiry monitor started (timezone=${env.timezone}, cron="0 8 * * *")`);
}

bootstrapWorker().catch((err) => {
  console.error('[Worker] Failed to start:', err);
  process.exit(1);
});
