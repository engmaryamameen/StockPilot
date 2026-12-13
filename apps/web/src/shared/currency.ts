export const currencyCodes = Intl.supportedValuesOf("currency");

export const currencyOptions = currencyCodes.map((code) => ({
  value: code,
  label: `${code} — ${new Intl.DisplayNames(["en"], { type: "currency" }).of(code) || code}`,
}));

export function fractionDigits(currency: string) {
  return (
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
  );
}

export function priceStep(currency: string) {
  const digits = fractionDigits(currency);
  return digits === 0 ? "1" : `0.${"0".repeat(digits - 1)}1`;
}

export function toMinor(value: string, currency: string) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return NaN;
  const digits = fractionDigits(currency);
  const fraction = match[2] || "";
  if (fraction.length > digits) return NaN;
  return Number(match[1]) * 10 ** digits + Number(fraction.padEnd(digits, "0"));
}

export function toMajorInput(value: number, currency: string) {
  const digits = fractionDigits(currency);
  const result = (value / 10 ** digits).toFixed(digits);
  return digits ? result.replace(/\.?0+$/, "") : result;
}
