import authModule from "../module/authModule.js";

const authController = {
    async sendOtp(request, res) {
        // ip: the address the server saw, never one the client sends
        return authModule.sendOtp({ ...request.body, ip: request.ip }, res);
    },

    async sendEmailOtp(request, res) {
        return authModule.sendEmailOtp({ ...request.body, ip: request.ip }, res);
    },

    async verifyOtp(request, res) {
        return authModule.verifyOtp(request.body, res);
    },

    async signUp(request, res) {
        // ip and user_agent are saved with the consents and the login session
        return authModule.signUp({ ...request.body, ip: request.ip, user_agent: request.get("user-agent") }, res);
    },

    async login(request, res) {
        // ip and user_agent are saved with this device's login
        return authModule.login({ ...request.body, ip: request.ip, user_agent: request.get("user-agent") }, res);
    },

    async forgotPassword(request, res) {
        return authModule.forgotPassword({ ...request.body, ip: request.ip }, res);
    },

    async resetPassword(request, res) {
        return authModule.resetPassword({ ...request.body, ip: request.ip }, res);
    },
};

export default authController;
