import * as hmUI from "@zos/ui";
import { resetPageBrightTime, setPageBrightTime } from "@zos/display";
import { localStorage } from "@zos/storage";
import { log as Logger } from "@zos/utils";
import { BasePage } from "@zeppos/zml/base-page";
import {
  BACKGROUND, CALORIE_RING, CALORIE_TEXT, CARBS_TEXT, DATE_TEXT, FAT_TEXT,
  KCAL_TEXT, MACRO_CARDS, MACRO_LABELS, PROTEIN_TEXT, REFRESH_BUTTON,
  STATUS_TEXT, TITLE_TEXT,
} from "zosLoader:./index.[pf].layout.js";

const logger = Logger.getLogger("daily_calories");
const CACHE_KEY = "daily_nutrition_snapshot";
const REFRESH_BRIGHT_TIME = 2147483000;

function errorMessage(error) {
  if (error && error.message) return error.message;
  try {
    return JSON.stringify(error);
  } catch (_) {
    return String(error);
  }
}

function isNutritionData(data) {
  return data && typeof data === "object"
    && typeof data.Date === "string"
    && Number.isFinite(Number(data.Protein))
    && Number.isFinite(Number(data.Carbohydrates))
    && Number.isFinite(Number(data.Fat))
    && Number.isFinite(Number(data.Total));
}

function nutritionDataEqual(first, second) {
  if (!first || !second) return false;
  return first.Date === second.Date
    && Number(first.Protein) === Number(second.Protein)
    && Number(first.Carbohydrates) === Number(second.Carbohydrates)
    && Number(first.Fat) === Number(second.Fat)
    && Number(first.Total) === Number(second.Total);
}

Page(
  BasePage({
    state: {
      loading: false,
      requestSequence: 0,
      requestState: "idle",
      statusText: "",
      buttonText: "Refresh",
      cachedData: null,
      displayedData: null,
      widgets: {},
    },

    build() {
      hmUI.createWidget(hmUI.widget.FILL_RECT, BACKGROUND);
      hmUI.createWidget(hmUI.widget.TEXT, TITLE_TEXT);
      this.state.widgets.date = hmUI.createWidget(hmUI.widget.TEXT, DATE_TEXT);
      hmUI.createWidget(hmUI.widget.ARC, CALORIE_RING);
      this.state.widgets.calories = hmUI.createWidget(hmUI.widget.TEXT, CALORIE_TEXT);
      this.state.widgets.kcal = hmUI.createWidget(hmUI.widget.TEXT, KCAL_TEXT);
      MACRO_CARDS.forEach((card) => hmUI.createWidget(hmUI.widget.FILL_RECT, card));
      MACRO_LABELS.forEach((label) => hmUI.createWidget(hmUI.widget.TEXT, label));
      this.state.widgets.protein = hmUI.createWidget(hmUI.widget.TEXT, PROTEIN_TEXT);
      this.state.widgets.carbs = hmUI.createWidget(hmUI.widget.TEXT, CARBS_TEXT);
      this.state.widgets.fat = hmUI.createWidget(hmUI.widget.TEXT, FAT_TEXT);
      this.state.widgets.status = hmUI.createWidget(hmUI.widget.TEXT, STATUS_TEXT);
      this.state.widgets.refresh = hmUI.createWidget(hmUI.widget.BUTTON, {
        ...REFRESH_BUTTON,
        click_func: () => {
          logger.log(`${this.state.buttonText} pressed`);
          this.fetchToday();
        },
      });

      this.loadCache();
      this.fetchToday();
    },

    setText(widget, text) {
      widget.setProperty(hmUI.prop.TEXT, String(text));
    },

    setStatus(status) {
      this.state.statusText = status;
      this.setText(this.state.widgets.status, status);
      logger.log(`Status change: ${status || "(clear)"}`);
    },

    setButtonText(text) {
      this.state.buttonText = text;
      this.setText(this.state.widgets.refresh, text);
    },

    setLoading(loading) {
      this.state.loading = loading;
      if (loading) {
        this.state.requestState = "checking";
        this.setStatus("Checking...");
      }
    },

    loadCache() {
      try {
        let cachedData = localStorage.getItem(CACHE_KEY, null);
        if (typeof cachedData === "string") cachedData = JSON.parse(cachedData);

        if (!isNutritionData(cachedData)) {
          logger.log("No cache found");
          return;
        }

        this.state.cachedData = cachedData;
        this.renderToday(cachedData);
        logger.log(`Cache loaded: ${JSON.stringify(cachedData)}`);
      } catch (error) {
        logger.log(`No cache found: ${errorMessage(error)}`);
      }
    },

    saveCache(data) {
      try {
        localStorage.setItem(CACHE_KEY, data);
        this.state.cachedData = data;
        logger.log(`Cache updated: ${JSON.stringify(data)}`);
      } catch (error) {
        // A storage failure must not turn a successful API fetch into an error.
        this.state.cachedData = data;
        logger.log(`Cache save error: ${errorMessage(error)}`);
      }
    },

    renderToday(data) {
      this.setText(this.state.widgets.date, data.Date);
      this.setText(this.state.widgets.calories, data.Total);
      this.setText(this.state.widgets.protein, `${data.Protein}g`);
      this.setText(this.state.widgets.carbs, `${data.Carbohydrates}g`);
      this.setText(this.state.widgets.fat, `${data.Fat}g`);
      this.state.displayedData = data;
    },

    async fetchToday() {
      if (this.state.loading) {
        logger.log("Refresh ignored: request already in progress");
        return;
      }

      this.state.requestSequence += 1;
      const requestId = this.state.requestSequence;
      this.setLoading(true);

      try {
        const brightTimeResult = setPageBrightTime({
          brightTime: REFRESH_BRIGHT_TIME,
        });
        logger.log(
          `[${requestId}] Screen wake lock ${brightTimeResult === 0 ? "acquired" : `failed (${brightTimeResult})`}`
        );
        logger.log(`[${requestId}] Checking started`);
        if (this.state.displayedData) {
          logger.log(
            `[${requestId}] Cached snapshot being preserved: ${JSON.stringify(this.state.displayedData)}`
          );
        }

        const result = await this.request(
          { method: "GET_TODAY", params: { requestId } },
          { timeout: 20000 }
        );
        logger.log(`[${requestId}] Raw response received: ${JSON.stringify(result)}`);

        if (!result || !result.ok || !result.data) {
          throw new Error((result && result.error) || "Invalid API response");
        }

        logger.log(`[${requestId}] Success: ${JSON.stringify(result.data)}`);
        const dataChanged = !nutritionDataEqual(
          result.data,
          this.state.displayedData
        );
        logger.log(
          `[${requestId}] Comparison: ${dataChanged ? "changed" : "unchanged"}`
        );
        this.renderToday(result.data);
        this.saveCache(result.data);
        this.state.requestState = "success";
        this.setStatus(dataChanged ? "Updated" : "Up to date");
        this.setButtonText("Refresh");
      } catch (error) {
        const message = errorMessage(error);
        logger.log(`[${requestId}] Error: ${message}`);
        this.state.requestState = "failed";
        if (this.state.displayedData) {
          logger.log(`[${requestId}] Refresh failed while cache preserved`);
          this.setStatus(`Error: ${message} Refresh failed · cached`);
        } else {
          this.setStatus("Couldn't load data");
        }
        this.setButtonText("Try again");
      } finally {
        try {
          const resetBrightTimeResult = resetPageBrightTime();
          logger.log(
            `[${requestId}] Screen wake lock ${resetBrightTimeResult === 0 ? "released" : `release failed (${resetBrightTimeResult})`}`
          );
        } catch (error) {
          logger.log(`[${requestId}] Screen wake lock release error: ${errorMessage(error)}`);
        }

        this.state.loading = false;
        logger.log(`[${requestId}] Request completion/final cleanup`);
        logger.log(
          `[${requestId}] Final UI/status state: request=${this.state.requestState}, status=${this.state.statusText}, button=${this.state.buttonText}, data=${this.state.displayedData ? this.state.displayedData.Date : "none"}`
        );
      }
    },
  })
);
