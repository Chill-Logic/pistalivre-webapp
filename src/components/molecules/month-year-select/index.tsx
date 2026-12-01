import { Box } from "@/components/atoms/box";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { MONTH_NAMES } from "@/constants/months";

type MonthYearSelectProps = {
  /** "YYYY-MM". */
  month: string;
  /** The years to offer (e.g. the contract's first year to next year). */
  years: number[];
  onChange: (month: string) => void;
};

/** [novembro ▾] [2026 ▾] — a month by name and a year, as two selects. */
export function MonthYearSelect({ month, years, onChange }: MonthYearSelectProps) {
  const [year, value] = month.split("-");
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <Box className="flex items-center gap-2">
      <Select value={value} onValueChange={(next) => onChange(`${year}-${next}`)}>
        <SelectTrigger aria-label="Mês" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTH_NAMES.map((name, index) => (
            <SelectItem key={name} value={pad(index + 1)}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={year} onValueChange={(next) => onChange(`${next}-${value}`)}>
        <SelectTrigger aria-label="Ano" className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((y) => (
            <SelectItem key={y} value={String(y)}>
              {y}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Box>
  );
}
