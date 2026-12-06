// Test script to check WordPress API connectivity.
// Run from the repo root: `node scripts/debug/test-manifest.js`
import https from "https";
import http from "http";

// Node reads .env itself; no dotenv needed
process.loadEnvFile();

const log = {
	info: (message) => {
		console.log("[INFO]", message);
	},
	error: (message) => {
		console.error("[ERROR]", message);
	},
};

const wpApiUrl = process.env.WORDPRESS_API_URL;

const username = process.env.WP_APP_USERNAME;
const password = process.env.WP_APP_PASSWORD;

const auth = Buffer.from(`${username}:${password}`).toString("base64");

const query = `{
  generalSettings {
    title
    description
    url
    language
  }
}`;

const options = {
	method: "POST",
	headers: {
		"Content-Type": "application/json",
		Accept: "application/json",
		Authorization: `Basic ${auth}`,
	},
};

const urlObj = new URL(wpApiUrl);
options.hostname = urlObj.hostname;
options.path = urlObj.pathname + urlObj.search;
options.port = urlObj.port || (urlObj.protocol === "https:" ? 443 : 80);

const requestBody = JSON.stringify({
	query,
});

log.info("Testing WordPress GraphQL API connectivity...");
log.info(`URL: ${wpApiUrl}`);
log.info(`Username: ${username ? username : "(not set)"}`);
log.info(`Password: ${password ? "(set)" : "(not set)"}`);

const requestModule = urlObj.protocol === "https:" ? https : http;

const req = requestModule.request(options, (res) => {
	log.info(`Status: ${res.statusCode} ${res.statusMessage}`);
	log.info("Headers: " + JSON.stringify(res.headers));

	let data = "";
	res.on("data", (chunk) => {
		data += chunk;
	});

	res.on("end", () => {
		log.info("Response data:");
		try {
			const parsedData = JSON.parse(data);
			log.info(JSON.stringify(parsedData, null, 2));
		} catch {
			log.info("Could not parse response as JSON:");
			log.info(data);
		}
	});
});

req.on("error", (error) => {
	log.error("Error making request: " + error.message);
});

req.write(requestBody);
req.end();
