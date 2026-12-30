import { cleanUp } from './cleanup';
import { sendDueReminders } from './due-reminders';

const MINUTE_MS = 60 * 1000;

function every(intervalMs: number, name: string, job: () => Promise<void>): () => void {
  let isRunning = false;
  const run = async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      await job();
    } catch (error) {
      console.error(`Job ${name} failed`, error);
    } finally {
      isRunning = false;
    }
  };
  void run();
  const timer = setInterval(run, intervalMs);
  return () => clearInterval(timer);
}

export function startJobs(): () => void {
  const stops = [
    every(5 * MINUTE_MS, 'due-reminders', () => sendDueReminders()),
    every(60 * MINUTE_MS, 'cleanup', () => cleanUp()),
  ];
  return () => stops.forEach((stop) => stop());
}
