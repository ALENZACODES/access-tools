/**
 * Alias -> canonical catalog id. Extends existing place-contract names rather than forking them.
 * `door_clear_width` is the existing place-contract name; it resolves to `door_clear_width_mm`
 * (same field, unit made explicit). `change_table` resolves to the generic
 * `changing_table` field, which is not `adult_change_table`.
 */
export const ALIASES: Record<string, string> = {
  door_clear_width: "door_clear_width_mm",
  door_width_mm: "door_clear_width_mm",
  change_table: "changing_table",
  ceiling_hoist: "hoist",
  snowbank: "curb_snowbank",
  powerchair_charging: "charging_powerchair",
  washroom_no_purchase: "open_without_purchase",
};
