import onboardingModule from "../module/onboardingModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser, request.files, request.params)
const onboardingController = {
    async getStatus(request, res) {
        return onboardingModule.getStatus(request, res);
    },

    async uploadDocuments(request, res) {
        return onboardingModule.uploadDocuments(request, res);
    },

    async selectType(request, res) {
        return onboardingModule.selectType(request, res);
    },

    async verifyIdentity(request, res) {
        return onboardingModule.verifyIdentity(request, res);
    },

    async saveClientAttestation(request, res) {
        return onboardingModule.saveClientAttestation(request, res);
    },

    async verifyDomain(request, res) {
        return onboardingModule.verifyDomain(request, res);
    },

    async sendWorkEmailCode(request, res) {
        return onboardingModule.sendWorkEmailCode(request, res);
    },

    async verifyWorkEmail(request, res) {
        return onboardingModule.verifyWorkEmail(request, res);
    },

    async enterApp(request, res) {
        return onboardingModule.enterApp(request, res);
    },

    async submitVerification(request, res) {
        return onboardingModule.submitVerification(request, res);
    },
};

export default onboardingController;
