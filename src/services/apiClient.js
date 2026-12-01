import { OutbreakInfoAPI } from "outbreak-info-api";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

if (!baseUrl) {
  throw new Error("VITE_API_BASE_URL is not set. Set it to the Muninn server root, without /v1.");
}

// The one Muninn client for the site. VITE_API_BASE_URL is the server root without "/v1": the client adds "/v1"
// itself.
export const api = new OutbreakInfoAPI(baseUrl);
