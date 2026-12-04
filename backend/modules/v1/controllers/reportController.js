import reportModule from "../module/reportModule.js";

const reportController = {
    async createReport(request, res) {
        return reportModule.createReport(request, res);
    },
};

export default reportController;
