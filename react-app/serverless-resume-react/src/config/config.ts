interface Config {
  apiUrl?: string;
}

// The visitor counter needs the API Gateway URL. Without it the site still renders
// and the counter reports itself as unavailable.
const apiUrl: string | undefined = import.meta.env.VITE_API_GATEWAY_URL;

if (!apiUrl) {
  console.warn("VITE_API_GATEWAY_URL is not defined. The visitor counter will be unavailable.");
}

export const config: Config = {
  apiUrl
};
