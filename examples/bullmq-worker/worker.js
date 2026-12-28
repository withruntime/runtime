import { Worker } from "bullmq";

const connection = { url: process.env.REDIS_URL };

new Worker("mail", async (job) => {
  console.log(`Sent to ${job.data.to}`);
}, { connection });
console.log("Waiting for jobs");
