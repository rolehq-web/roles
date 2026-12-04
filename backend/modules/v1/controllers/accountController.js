import accountModule from "../module/accountModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser and request.ip)
const accountController = {
    async getSettings(request, res) {
        return accountModule.getSettings(request, res);
    },

    async setGhostMode(request, res) {
        return accountModule.setGhostMode(request, res);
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
