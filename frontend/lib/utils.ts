export const date = (v: string | number) =>
  new Date(v).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const nextRun = (day: number, hour: string) => {
  const today = new Date(Date.now() + 19800000);
  const d = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      day,
      ...hour.split(":").map(Number),
    ),
  );
  if (d <= today) d.setUTCMonth(d.getUTCMonth() + 1);
  return (
    d.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    }) +
    " · " +
    hour +
    " IST"
  );
};
