import matchingModule from "../module/matchingModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser, request.params, request.body)
const matchingController = {
    async getDeck(request, res) {
        return matchingModule.getDeck(request, res);
    },

    async swipe(request, res) {
        return matchingModule.swipe(request, res);
    },

    async listRequests(request, res) {
        return matchingModule.listRequests(request, res);
    },

    async acceptRequest(request, res) {
        return matchingModule.acceptRequest(request, res);
    },

    async declineRequest(request, res) {
        return matchingModule.declineRequest(request, res);
    },

    async acceptApplication(request, res) {
        return matchingModule.acceptApplication(request, res);
    },

    async declineApplication(request, res) {
        return matchingModule.declineApplication(request, res);
    },

    async listMatches(request, res) {
        return matchingModule.listMatches(request, res);
    },

    async matchResume(request, res) {
        return matchingModule.matchResume(request, res);
    },

    async listPasses(request, res) {
        return matchingModule.listPasses(request, res);
    },

    async undoPass(request, res) {
        return matchingModule.undoPass(request, res);
    },

    async getCredits(request, res) {
        return matchingModule.getCredits(request, res);
    },
};

export default matchingController;
