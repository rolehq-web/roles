import resumeModule from "../module/resumeModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser)
const resumeController = {
    async listResumes(request, res) {
        return resumeModule.listResumes(request, res);
    },

    async uploadSignature(request, res) {
        return resumeModule.uploadSignature(request, res);
    },

    async saveUploadedResume(request, res) {
        return resumeModule.saveUploadedResume(request, res);
    },

    async makeDefault(request, res) {
        return resumeModule.makeDefault(request, res);
    },

    async deleteResume(request, res) {
        return resumeModule.deleteResume(request, res);
    },

    async resumeLink(request, res) {
        return resumeModule.resumeLink(request, res);
    },

    async downloadResume(request, res) {
        return resumeModule.downloadResume(request, res);
    },
};

export default resumeController;
