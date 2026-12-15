const localHosts = ["localhost", "127.0.0.1"];

export const API_URL = localHosts.includes(globalThis.location?.hostname)
    ? "http://127.0.0.1:3000"
    : "https://bancolombia-production-c4c06f01.up.railway.app";