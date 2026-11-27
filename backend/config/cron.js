import cron from "node-cron";

// Scheduled jobs, added after deployment (e.g. deleting old rows from otp_codes to keep the database small).
// One line per job (node-cron syntax: minute hour day month weekday), e.g. every day at 3 AM:
//   cron.schedule("0 3 * * *", deleteOldOtps);
const startCronJobs = () => {
};

export default startCronJobs;
