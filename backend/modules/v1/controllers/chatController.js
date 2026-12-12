import chatModule from "../module/chatModule.js";

// Logged-in APIs: the whole request goes to the module (it needs request.loginUser, request.params, request.body)
const chatController = {
    async realtimeTicket(request, res) {
        return chatModule.realtimeTicket(request, res);
    },

    async listChats(request, res) {
        return chatModule.listChats(request, res);
    },

    async listMessages(request, res) {
        return chatModule.listMessages(request, res);
    },

    async sendMessage(request, res) {
        return chatModule.sendMessage(request, res);
    },

    async sendFile(request, res) {
        return chatModule.sendFile(request, res);
    },

    async openFile(request, res) {
        return chatModule.openFile(request, res);
    },

    async markRead(request, res) {
        return chatModule.markRead(request, res);
    },
};

export default chatController;
