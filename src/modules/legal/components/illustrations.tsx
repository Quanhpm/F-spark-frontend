const INK = "var(--color-foreground)";
const ORANGE = "var(--color-brand-primary)";
const AMBER = "var(--color-brand-secondary)";
const PAPER = "var(--color-surface)";
const SAND = "var(--color-surface-warm)";
const SAND_DARK = "var(--color-border-warm)";

const SPARK = "M0-14Q2.6-2.6 14 0 2.6 2.6 0 14-2.6 2.6-14 0-2.6-2.6 0-14Z";

function Spark({ fill, scale = 1, x, y }: Readonly<{ fill: string; scale?: number; x: number; y: number }>) {
  return <path d={SPARK} fill={fill} transform={`translate(${x} ${y}) scale(${scale})`} />;
}

const CALENDAR_COLUMNS = [58, 116.8, 175.6, 234.4, 293.2];
const CALENDAR_ROWS = [118, 176, 234];
/** Days holding other events: covered, because F-Spark does not read them. */
const COVERED_DAYS = new Set(["0-1", "0-4", "1-0", "2-1", "2-2"]);

/** A calendar where only F-Spark's own event is visible, kept by a padlock. */
export function PrivacyIllustration() {
  return (
    <svg aria-hidden="true" className="block h-auto w-full" fill="none" viewBox="0 0 440 340">
      <defs>
        <pattern height="8" id="covered-day" patternTransform="rotate(45)" patternUnits="userSpaceOnUse" width="8">
          <path d="M0 0V8" stroke="#cdb99e" strokeWidth="5" />
        </pattern>
        <clipPath id="calendar-sheet">
          <rect height="262" rx="18" width="320" x="40" y="42" />
        </clipPath>
      </defs>

      <rect fill={SAND_DARK} height="262" rx="18" width="320" x="52" y="54" />
      <g clipPath="url(#calendar-sheet)">
        <rect fill={PAPER} height="262" width="320" x="40" y="42" />
        <rect fill={ORANGE} height="56" width="320" x="40" y="42" />
        <path d="M40 98H360" stroke={INK} strokeWidth="2.5" />
      </g>
      <rect height="262" rx="18" stroke={INK} strokeWidth="2.5" width="320" x="40" y="42" />
      <rect fill={PAPER} height="10" rx="5" width="86" x="64" y="66" />
      <rect fill={PAPER} height="10" opacity="0.6" rx="5" width="34" x="158" y="66" />
      {[108, 292].map((x) => (
        <rect fill={PAPER} height="32" key={x} rx="6" stroke={INK} strokeWidth="2.5" width="12" x={x - 6} y="24" />
      ))}

      {CALENDAR_ROWS.map((y, row) =>
        CALENDAR_COLUMNS.map((x, column) => {
          const covered = COVERED_DAYS.has(`${row}-${column}`);
          return (
            <g key={`${row}-${column}`}>
              <rect fill="#faf4ea" height="48" rx="9" width="48.8" x={x} y={y} />
              {covered && (
                <rect fill="url(#covered-day)" height="24" rx="6" width="36.8" x={x + 6} y={y + 12} />
              )}
            </g>
          );
        }),
      )}

      <rect fill={INK} height="60" rx="13" width="122" x="115" y="175" />
      <rect fill={ORANGE} height="60" rx="13" stroke={INK} strokeWidth="2.5" width="122" x="110" y="168" />
      <Spark fill={PAPER} scale={1.15} x={136} y={198} />
      <rect fill={PAPER} height="8" rx="4" width="56" x="160" y="185" />
      <rect fill={PAPER} height="8" opacity="0.65" rx="4" width="36" x="160" y="202" />

      <path d="M326 236V210a31 31 0 0 1 62 0V236" stroke={SAND} strokeWidth="25" />
      <rect fill={SAND} height="100" rx="23" width="118" x="298" y="222" />
      <path d="M326 240V210a31 31 0 0 1 62 0V240" stroke={INK} strokeWidth="12" />
      <rect fill={INK} height="86" rx="17" width="104" x="305" y="229" />
      <circle cx="357" cy="264" fill={AMBER} r="11" />
      <rect fill={AMBER} height="26" rx="4" width="8" x="353" y="266" />

      <Spark fill={AMBER} scale={1.3} x={398} y={74} />
      <Spark fill={ORANGE} scale={0.65} x={420} y={108} />
      <Spark fill={AMBER} scale={0.8} x={18} y={286} />
    </svg>
  );
}

function StepLabel({ children, x, y }: Readonly<{ children: string; x: number; y: number }>) {
  return (
    <text fill={INK} fontSize="15" fontWeight="700" textAnchor="middle" x={x} y={y}>
      {children}
    </text>
  );
}

/** The way of a group through the course, from its problem to its grade. */
export function JourneyIllustration() {
  return (
    <svg aria-hidden="true" className="block h-auto w-full" fill="none" viewBox="0 0 440 340">
      <path
        d="M66 244C70 150 118 128 166 138S232 262 290 240 316 128 364 92"
        stroke={INK}
        strokeDasharray="1 10"
        strokeLinecap="round"
        strokeWidth="4"
      />

      <circle cx="71" cy="249" fill={SAND_DARK} r="42" />
      <circle cx="66" cy="244" fill={PAPER} r="42" stroke={INK} strokeWidth="2.5" />
      <path
        d="M56 256c0-6-9-10-9-22a19 19 0 0 1 38 0c0 12-9 16-9 22Z"
        fill={AMBER}
        stroke={INK}
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
      <path d="M58 263H74M61 269H71" stroke={INK} strokeLinecap="round" strokeWidth="2.5" />
      <StepLabel x={66} y={312}>Problem</StepLabel>

      <circle cx="171" cy="143" fill={SAND_DARK} r="42" />
      <circle cx="166" cy="138" fill={PAPER} r="42" stroke={INK} strokeWidth="2.5" />
      <g stroke={INK} strokeLinejoin="round" strokeWidth="2.5">
        <path d="M135 158a13 13 0 0 1 26 0Z" fill={SAND_DARK} />
        <circle cx="148" cy="134" fill={SAND_DARK} r="7.5" />
        <path d="M171 158a13 13 0 0 1 26 0Z" fill={SAND_DARK} />
        <circle cx="184" cy="134" fill={SAND_DARK} r="7.5" />
        <path d="M149 162a17 17 0 0 1 34 0Z" fill={ORANGE} />
        <circle cx="166" cy="130" fill={ORANGE} r="10" />
      </g>
      <StepLabel x={166} y={206}>Group</StepLabel>

      <circle cx="295" cy="245" fill={SAND_DARK} r="42" />
      <circle cx="290" cy="240" fill={PAPER} r="42" stroke={INK} strokeWidth="2.5" />
      <g stroke={INK} strokeLinejoin="round" strokeWidth="2.5">
        <path d="M269 221h42a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H288l-11 9v-9h-8a5 5 0 0 1-5-5V226a5 5 0 0 1 5-5Z" fill={AMBER} />
        <path d="M275 233H305M275 242H294" strokeLinecap="round" />
      </g>
      <StepLabel x={290} y={308}>Mentor</StepLabel>

      <circle cx="370" cy="98" fill={INK} r="54" />
      <circle cx="364" cy="92" fill={ORANGE} r="54" stroke={INK} strokeWidth="2.5" />
      <rect fill={PAPER} height="62" rx="7" stroke={INK} strokeWidth="2.5" width="50" x="339" y="61" />
      <path d="M350 76H378M350 86H368" stroke={SAND_DARK} strokeLinecap="round" strokeWidth="4" />
      <path d="m351 105 8 8 17-19" stroke={ORANGE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
      <StepLabel x={380} y={174}>Grade</StepLabel>

      <Spark fill={AMBER} scale={1.3} x={286} y={44} />
      <Spark fill={ORANGE} scale={0.7} x={264} y={74} />
      <Spark fill={AMBER} scale={0.8} x={60} y={150} />
    </svg>
  );
}
