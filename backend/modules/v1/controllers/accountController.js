import accountModule from "../module/accountModule.js";
import standingModule from "../module/standingModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser and request.ip)
const accountController = {
    async getSettings(request, res) {
        return accountModule.getSettings(request, res);
    },

    // Recruiters: their company, worked out from their jobs and verification steps (nothing stored)
    async getCompany(request, res) {
        return accountModule.getCompany(request, res);
    },

    async setGhostMode(request, res) {
        return accountModule.setGhostMode(request, res);
    },

    // Credits (recruiters) and warnings, worked out from what happened (nothing stored)
    async getStanding(request, res) {
        return standingModule.getStanding(request, res);
    },

    async sendEmailCode(request, res) {
        return accountModule.sendEmailCode(request, res);
    },

    async verifyEmail(request, res) {
        return accountModule.verifyEmail(request, res);
    },

    async sendPhoneCode(request, res) {
        return accountModule.sendPhoneCode(request, res);
    },

    async verifyPhone(request, res) {
        return accountModule.verifyPhone(request, res);
    },

    async deleteAccount(request, res) {
        return accountModule.deleteAccount(request, res);
    },
};

export default accountController;
