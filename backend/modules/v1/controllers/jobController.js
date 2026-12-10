import jobModule from "../module/jobModule.js";

const jobController = {
    // Public APIs: only the cleaned query values / the id from the URL go to the module
    async listJobs(request, res) {
        return jobModule.listJobs({ ...request.body }, res);
    },

    async listFacets(request, res) {
        return jobModule.listFacets({}, res);
    },

    async getJob(request, res) {
        return jobModule.getJob({ id: request.params.id }, res);
    },

    // Logged-in APIs: the whole request (the module needs request.loginUser, request.params)
    async applyJob(request, res) {
        return jobModule.applyJob(request, res);
    },

    async listMyJobs(request, res) {
        return jobModule.listMyJobs(request, res);
    },

    async createJob(request, res) {
        return jobModule.createJob(request, res);
    },

    async updateJob(request, res) {
        return jobModule.updateJob(request, res);
    },

    async deleteJob(request, res) {
        return jobModule.deleteJob(request, res);
    },

    async listApplications(request, res) {
        return jobModule.listApplications(request, res);
    },

    async listSaved(request, res) {
        return jobModule.listSaved(request, res);
    },

    async saveJob(request, res) {
        return jobModule.saveJob(request, res);
    },

    async unsaveJob(request, res) {
        return jobModule.unsaveJob(request, res);
    },
};

export default jobController;
