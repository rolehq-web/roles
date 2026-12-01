import profileModule from "../module/profileModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser)
const profileController = {
    async getProfile(request, res) {
        return profileModule.getProfile(request, res);
    },

    async autoBuild(request, res) {
        return profileModule.autoBuild(request, res);
    },

    async saveProfile(request, res) {
        return profileModule.saveProfile(request, res);
    },
};

export default profileController;
