import api from "../api/axiosClient";

const wifiService = {
    // ស្វែងរកបញ្ជី Wi-Fi ជុំវិញខ្លួន
    scan: async () => {
        const res = await api.get("/wifi/scan");
        return res.data;
    },

    // ភ្ជាប់ទៅកាន់ Wi-Fi តាម SSID និង Password
    connect: async (ssid, password) => {
        const res = await api.post("/wifi/connect", { ssid, password });
        return res.data;
    },

    // ពិនិត្យមើល Wi-Fi ដែលកំពុងភ្ជាប់បច្ចុប្បន្ន
    getCurrent: async () => {
        const res = await api.get("/wifi/current");
        return res.data;
    },
};

export default wifiService;