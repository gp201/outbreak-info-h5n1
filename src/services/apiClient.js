import { OutbreakInfoAPI } from "outbreak-info-api";

// The one Muninn client for the site. vite.config.js refuses to build or serve without VITE_API_BASE_URL.
export const api = new OutbreakInfoAPI(import.meta.env.VITE_API_BASE_URL);
