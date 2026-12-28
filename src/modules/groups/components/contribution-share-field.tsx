import { TextInput } from "@/shared/components";

/** The share typed in, or null while it is not a percentage from 0 to 100 with at most two decimals. */
export function parsePercent(value: string) {
  const text = value.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const percent = Number(text);
  return percent <= 100 ? percent : null;
}

function formatScore(value: number) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(value);
}

type ContributionShareFieldProps = {
  groupScore: number;
  maxScore: number;
  onChange: (value: string) => void;
  /** Tells the fields apart when several students join at once. */
  studentName?: string;
  title: string;
  value: string;
};

/** The share a student gets of a milestone their new group was already graded for. */
export function ContributionShareField({
  groupScore,
  maxScore,
  onChange,
  studentName,
  title,
  value,
}: ContributionShareFieldProps) {
  const percent = parsePercent(value);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_120px] items-start gap-3 rounded-xl border border-border bg-background p-3">
      <div className="grid min-w-0 gap-1">
        <span className="text-sm font-semibold break-words text-foreground">{title}</span>
        <span className="text-xs text-muted">
          Group score {formatScore(groupScore)} / {formatScore(maxScore)}
        </span>
        <span aria-live="polite" className="text-xs font-semibold text-foreground">
          {percent === null
            ? "Enter 0 to 100"
            : `Student gets ${formatScore((groupScore * percent) / 100)} (${percent}%)`}
        </span>
      </div>
      <TextInput
        aria-label={`Contribution${studentName ? ` of ${studentName}` : ""} for ${title}, percent`}
        inputMode="decimal"
        onChange={(event) => onChange(event.target.value)}
        placeholder="%"
        value={value}
      />
    </div>
  );
}
