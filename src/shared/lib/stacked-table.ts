/**
 * Class names for a table that turns each row into a small card on phones (≤760px),
 * the width at which the admin pages switch tables for cards.
 *
 * Use it for tables whose rows hold inputs or actions, where a separate card list
 * would duplicate the row's state. Give each field cell a `data-label`; it is shown
 * beside the value on phones because the header row is hidden there.
 */
export const stackedTable = {
  table: "w-full border-collapse text-sm max-[760px]:block",
  head: "max-[760px]:hidden",
  body: "max-[760px]:block",
  row: "max-[760px]:grid max-[760px]:gap-1.5 max-[760px]:py-3",
  /** A cell shown as the card's heading on phones, without a label. */
  titleCell: "max-[760px]:p-0",
  /** A cell shown as "label … value" on phones. */
  cell: [
    "max-[760px]:flex max-[760px]:min-w-0 max-[760px]:items-center max-[760px]:justify-between max-[760px]:gap-3",
    "max-[760px]:p-0 max-[760px]:text-right",
    "max-[760px]:before:shrink-0 max-[760px]:before:text-left max-[760px]:before:text-xs",
    "max-[760px]:before:font-medium max-[760px]:before:text-muted max-[760px]:before:content-[attr(data-label)]",
  ].join(" "),
} as const;
