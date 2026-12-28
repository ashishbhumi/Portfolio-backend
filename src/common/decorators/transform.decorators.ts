import { Transform } from 'class-transformer';

/** Trims strings; "" becomes null so optional text fields can be cleared. */
export const TrimToNull = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const t = value.trim();
    return t === '' ? null : t;
  });

/** Trims strings, keeps "" (lets @IsNotEmpty report it). */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Trims and de-duplicates a string array, dropping blanks. */
export const TrimArray = () =>
  Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? [
          ...new Set(
            (value as unknown[])
              .map((v) => (typeof v === 'string' ? v.trim() : v))
              .filter((v) => v !== ''),
          ),
        ]
      : value,
  );

/** "true"/"false" query strings → booleans. */
export const QueryBoolean = () =>
  Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  );
