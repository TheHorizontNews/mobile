import { MaterialDesignIcons } from "@react-native-vector-icons/material-design-icons";
import type { ComponentProps } from "react";

type Glyph = ComponentProps<typeof MaterialDesignIcons>["name"];

const MAP: Record<string, Glyph> = {
  heart: "heart", heartEmpty: "heart-outline", flame: "fire", fire: "fire", briefcase: "briefcase-variant", brain: "brain",
  sword: "sword", dumbbell: "dumbbell", bolt: "lightning-bolt", home: "home-variant", alert: "alert-octagon",
  gamepad: "gamepad-variant", screen: "monitor-shimmer", coffee: "coffee", ticket: "ticket-confirmation", snow: "snowflake",
  trophy: "trophy", piggy: "piggy-bank", clock: "clock-outline", sparkles: "star-four-points", shield: "shield-crown",
  compass: "compass-rose", settings: "cog", store: "storefront", bag: "bag-personal", tasks: "format-list-checks",
  book: "book-open-variant", run: "run-fast", water: "water", meditation: "meditation", music: "music", bike: "bike",
  flower: "flower", gift: "gift", headphones: "headphones", target: "target", airplane: "airplane",
  drag: "drag-vertical", edit: "pencil", plus: "plus", close: "close", pause: "pause", play: "play", check: "check-bold",
  undo: "undo-variant", redo: "redo-variant", journal: "book-clock", export: "export-variant", import: "file-import",
  palette: "palette", skull: "skull-crossbones", lock: "lock", volume: "volume-high", bell: "bell-ring", vibrate: "vibrate",
  delete: "delete-outline", chevronDown: "chevron-down", chevronUp: "chevron-up", flag: "flag-checkered", cloud: "content-save-check",
  chest: "treasure-chest", timer: "timer-sand", star: "star", crown: "crown", step: "checkbox-marked-circle-outline",
  stepEmpty: "checkbox-blank-circle-outline", campfire: "campfire", breath: "weather-windy", bellOff: "bell-outline", half: "circle-half-full", menu: "menu", calendar: "calendar-month", chevronLeft: "chevron-left", chevronRight: "chevron-right", info: "information-outline", party: "party-popper", comment: "comment-text-outline", stop: "stop", school: "school",
};

export function Icon({ name, size = 22, color }: { name: string; size?: number; color: string }) {
  return <MaterialDesignIcons name={MAP[name] || (name as Glyph) || "lightning-bolt"} size={size} color={color} />;
}
