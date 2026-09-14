import { BaseSideService } from "@zeppos/zml/base-side";
import { BASE_API_URL } from "../utils/config/api";

const MONTH_NAMES = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

function buildTodayUrl() {
  const currentMonth = MONTH_NAMES[new Date().getMonth()];
  return `${BASE_API_URL}?sheetName=${currentMonth}&returnType=today`;
}

function parseTodayResponse(body) {
  const parsed = typeof body === "string" ? JSON.parse(body) : body;
  if (!parsed || typeof parsed !== "object") throw new Error("API returned an invalid response");

  // Zero is valid nutrition data, so values are defaulted explicitly.
  return {
    Date: String(parsed.Date || "--.--.----"),
    Protein: Number(parsed.Protein ?? 0),
    Carbohydrates: Number(parsed.Carbohydrates ?? 0),
    Fat: Number(parsed.Fat ?? 0),
    Total: Number(parsed.Total ?? 0),
  };
}

function errorMessage(error) {
  if (error && error.message) return error.message;
  try {
    return JSON.stringify(error);
  } catch (_) {
    return String(error);
  }
}

function logValue(value) {
  try {
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch (_) {
    return String(value);
  }
}

async function fetchToday(requestId) {
  const requestUrl = buildTodayUrl();
  console.log(`[Daily Calories][${requestId}] Fetch started`);
  console.log(`[Daily Calories][${requestId}] Final request URL: ${requestUrl}`);
  const response = await fetch({ url: requestUrl, method: "GET" });
  console.log(`[Daily Calories][${requestId}] Raw response status: ${response.status}`);
  console.log(`[Daily Calories][${requestId}] Raw response body: ${logValue(response.body)}`);

  const today = parseTodayResponse(response.body);
  console.log(
    `[Daily Calories][${requestId}] Parsed JSON: ${JSON.stringify(today)}`
  );
  return today;
}

AppSideService(
  BaseSideService({
    onInit() {},
    async onRequest(req, res) {
      const requestId = req.params && req.params.requestId
        ? req.params.requestId
        : "unknown";

      if (req.method !== "GET_TODAY") {
        res(null, { ok: false, error: "Unknown request" });
        return;
      }

      try {
        const today = await fetchToday(requestId);
        console.log(`[Daily Calories][${requestId}] Fetch success`);
        res(null, { ok: true, data: today, requestId });
      } catch (error) {
        const message = errorMessage(error);
        console.log(`[Daily Calories][${requestId}] Fetch error: ${message}`);
        res(null, { ok: false, error: message, requestId });
      } finally {
        console.log(`[Daily Calories][${requestId}] Request complete`);
      }
    },
    onRun() {},
    onDestroy() {},
  })
);
