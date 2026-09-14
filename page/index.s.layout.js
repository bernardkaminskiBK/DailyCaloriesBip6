import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";
import { DEVICE_HEIGHT, DEVICE_WIDTH } from "../utils/config/device";

const WHITE = 0xf4f6f5;
const MUTED = 0x858d91;
const ACCENT = 0x72a99a;
const PANEL = 0x15191d;
const centeredText = {
  x: 0,
  w: DEVICE_WIDTH,
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
};

export const BACKGROUND = {
  x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x000000,
};

export const TITLE_TEXT = {
  ...centeredText,
  y: px(14), h: px(24),
  color: WHITE, text_size: px(18),
  text: "DAILY CALORIES",
};

export const DATE_TEXT = {
  ...centeredText,
  y: px(319), h: px(19),
  color: MUTED, text_size: px(16),
  text: "--.--.----",
};

// Fixed decoration only. It does not encode a target or percentage.
export const CALORIE_RING = {
  x: px(109), y: px(66), w: px(172), h: px(172),
  start_angle: -220, end_angle: 40,
  color: 0x26312f, line_width: px(3),
};

export const CALORIE_TEXT = {
  ...centeredText,
  y: px(88), h: px(70),
  color: WHITE, text_size: px(54),
  text: "--",
};

export const KCAL_TEXT = {
  ...centeredText,
  y: px(158), h: px(27),
  color: ACCENT, text_size: px(20),
  text: "kcal",
};

const cardXs = [px(16), px(138), px(260)];
export const MACRO_CARDS = cardXs.map((x) => ({
  x, y: px(246), w: px(114), h: px(69),
  radius: px(15), color: PANEL,
}));

const macroLabel = {
  y: px(252), w: px(114), h: px(22),
  color: MUTED, text_size: px(16),
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
};

export const MACRO_LABELS = [
  { ...macroLabel, x: cardXs[0], text: "PROTEIN" },
  { ...macroLabel, x: cardXs[1], text: "CARBS" },
  { ...macroLabel, x: cardXs[2], text: "FAT" },
];

const macroValue = {
  y: px(273), w: px(114), h: px(35),
  color: WHITE, text_size: px(25),
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
  text: "--g",
};

export const PROTEIN_TEXT = { ...macroValue, x: cardXs[0] };
export const CARBS_TEXT = { ...macroValue, x: cardXs[1] };
export const FAT_TEXT = { ...macroValue, x: cardXs[2] };

export const STATUS_TEXT = {
  ...centeredText,
  y: px(340), h: px(27),
  color: MUTED, text_size: px(19),
  text: "",
};

export const REFRESH_BUTTON = {
  x: (DEVICE_WIDTH - px(178)) / 2,
  y: px(372), w: px(178), h: px(54),
  radius: px(27),
  normal_color: 0x1b2024,
  press_color: 0x2a3135,
  color: WHITE,
  text_size: px(22),
  text: "Refresh",
};
