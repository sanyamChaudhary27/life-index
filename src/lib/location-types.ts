export interface CountryOption {
  id: number;
  name: string;
  iso2: string;
  iso3: string;
  aliases?: string[];
}

export const SEX_OPTIONS: { value: "total" | "male" | "female"; label: string }[] = [
  { value: "total", label: "Everyone" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];
