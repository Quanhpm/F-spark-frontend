function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toDateTimeLocalValue(value: Date) {
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(
    value.getDate(),
  )}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

export function getMinimumDateTimeLocal() {
  const minimum = new Date();
  minimum.setSeconds(0, 0);
  minimum.setMinutes(minimum.getMinutes() + 1);
  return toDateTimeLocalValue(minimum);
}

const vietnamParts = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  month: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
});

/** The value of a datetime-local input that shows this moment in Vietnam time, whatever the device's zone. */
export function toVietnamDateTimeLocal(value: Date | string) {
  const parts = Object.fromEntries(
    vietnamParts.formatToParts(new Date(value)).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** The moment meant by a datetime-local value entered as Vietnam time; null when it is incomplete. */
export function fromVietnamDateTimeLocal(value: string) {
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function formatVietnamDateTime(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    hourCycle: "h23",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}
