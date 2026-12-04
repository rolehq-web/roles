import cron from "node-cron";
import { expireRequests } from "../modules/v1/module/matchingModule.js";

// Scheduled jobs, added after deployment (e.g. deleting old rows from otp_codes to keep the database small).
// One line per job (node-cron syntax: minute hour day month weekday), e.g. every day at 3 AM:
//   cron.schedule("0 3 * * *", deleteOldOtps);
const startCronJobs = () => {
    // Every night at 2 AM: requests nobody answered in constant.MATCHING.REQUEST_DAYS become expired
    // (the request APIs also expire a user's own requests when they are read)
    cron.schedule("0 2 * * *", () => {
        expireRequests().catch((error) => console.error("cron: expiring requests failed:", error.message));
    });
};

export default startCronJobs;
