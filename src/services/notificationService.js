import api from "../api/axiosClient";
export const notificationService = {
    async getAlerts() {
        const res = await api.get("/notifications");
        return res?.data?.data ?? res?.data ?? [];
    },

    async markAsRead(id) {
        return api.patch(`/notifications/${id}/read`);
    },

    async markAllAsRead() {
        return api.patch("/notifications/read-all");
    },
};

export default notificationService;