export function toCsv(rows: readonly (readonly unknown[])[]): string {
  return (
    rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
