import { OutbreakInfoAPI } from "outbreak-info-api";

// The one Muninn client for the site. VITE_API_BASE_URL is the server root without "/v1": the client adds "/v1"
// itself. Pass it explicitly, because the client otherwise defaults to https://api.outbreak.info (SARS-CoV-2).
export const api = new OutbreakInfoAPI(import.meta.env.VITE_API_BASE_URL);
