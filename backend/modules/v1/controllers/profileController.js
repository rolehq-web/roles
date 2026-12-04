import profileModule from "../module/profileModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser)
const profileController = {
    async getProfile(request, res) {
        return profileModule.getProfile(request, res);
    },

    async autoBuild(request, res) {
        return profileModule.autoBuild(request, res);
    },

    async uploadFile(request, res) {
        return profileModule.uploadFile(request, res);
    },

    async openFile(request, res) {
        return profileModule.openFile(request, res);
    },

    async saveProfile(request, res) {
        return profileModule.saveProfile(request, res);
    },
};

export default profileController;