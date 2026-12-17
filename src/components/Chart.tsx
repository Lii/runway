import { formatCompact, formatMoney, formatMonth } from "../lib/money";
import type { MonthRow } from "../lib/forecast";

const WIDTH = 760;
const HEIGHT = 280;
const PAD = { top: 18, right: 16, bottom: 34, left: 64 };

// Round a range out to tidy tick values.
function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const rough = span / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
  const ticks: number[] = [];
  for (let value = Math.floor(min / step) * step; value <= max + step / 2; value += step) ticks.push(value);
  return ticks;
}

// Balance at the end of each month as a line, with each month's net flow as a bar
// beneath it. Drawn by hand in SVG: one chart does not justify a chart library.
export function Chart({ rows, opening }: { rows: MonthRow[]; opening: number }) {
  if (rows.length === 0) return null;
  const balances = [opening, ...rows.map((row) => row.balance)];
  const nets = rows.map((row) => row.net);
  const ticks = niceTicks(Math.min(0, ...balances, ...nets), Math.max(0, ...balances, ...nets));
  const low = ticks[0];
  const high = ticks.at(-1) ?? 1;
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (innerW * (i + 0.5)) / rows.length;
  const y = (v: number) => PAD.top + innerH * (1 - (v - low) / (high - low));
  const band = innerW / rows.length;
  const line = rows.map((row, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(row.balance).toFixed(1)}`).join(" ");
  const area = `${line} L${x(rows.length - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;
  const labelEvery = rows.length > 12 ? 3 : 1;

  return (
    <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
      aria-label={`Cash balance over ${rows.length} months, ending at ${formatMoney(rows.at(-1)?.balance ?? opening)}`}>
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d4b05e" stopOpacity="0.28" />
          <stop offset="1" stopColor="#d4b05e" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? "axis zero" : "axis"} />
          <text x={PAD.left - 10} y={y(tick) + 4} textAnchor="end" className="tick">{formatCompact(tick)}</text>
        </g>
      ))}
      {rows.map((row, i) => (
        <rect key={row.month} x={x(i) - band * 0.28} width={band * 0.56}
          y={Math.min(y(row.net), y(0))} height={Math.abs(y(row.net) - y(0))}
          className={row.net < 0 ? "bar out" : "bar in"}>
          <title>{`${formatMonth(row.month)}: net ${formatMoney(row.net)}, balance ${formatMoney(row.balance)}`}</title>
        </rect>
      ))}
      <path d={area} fill="url(#fill)" />
      <path d={line} className="line" />
      {rows.map((row, i) => (
        <circle key={row.month} cx={x(i)} cy={y(row.balance)} r={3.2} className={row.balance < 0 ? "dot bad" : "dot"} />
      ))}
      {rows.map((row, i) => i % labelEvery === 0 && (
        <text key={row.month} x={x(i)} y={HEIGHT - 12} textAnchor="middle" className="tick">{formatMonth(row.month, true)}</text>
      ))}
    </svg>
  );
}
