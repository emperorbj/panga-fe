"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import type { ScorePoint } from "@/lib/api/types"
import { formatDateTime } from "@/lib/format"

const config = {
  score: { label: "Score", color: "var(--chart-1)" },
} satisfies ChartConfig

const shortDate = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
})

export function ScoreTrend({ trend }: { trend: ScorePoint[] }) {
  if (trend.length < 2) {
    return (
      <p className="flex h-52 items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-balance text-muted-foreground">
        The line starts after a second scan. Run one after you fix something, or
        turn on scheduled scans.
      </p>
    )
  }
  const points = trend.toReversed()

  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-52 w-full"
      role="img"
      aria-label={`Score of the latest ${trend.length} scans, from ${points[0].score} to ${trend[0].score}`}
    >
      <AreaChart
        data={points}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              stopColor="var(--color-score)"
              stopOpacity={0.22}
            />
            <stop offset="1" stopColor="var(--color-score)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <YAxis
          domain={[0, 100]}
          ticks={[0, 50, 100]}
          width={30}
          axisLine={false}
          tickLine={false}
        />
        <XAxis
          dataKey="scanId"
          tickFormatter={(scanId: string) => {
            const point = points.find((item) => item.scanId === scanId)
            return point ? shortDate.format(new Date(point.finishedAt)) : ""
          }}
          axisLine={false}
          tickLine={false}
          tickMargin={8}
          minTickGap={40}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--border)" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as ScorePoint | undefined
            return active && point ? (
              <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                <p className="text-base font-semibold tabular-nums">
                  {point.score}
                </p>
                <p className="text-muted-foreground">
                  {formatDateTime(point.finishedAt)}
                </p>
              </div>
            ) : null
          }}
        />
        <Area
          dataKey="score"
          type="linear"
          stroke="var(--color-score)"
          strokeWidth={2}
          fill="url(#score-fill)"
          activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
        />
      </AreaChart>
    </ChartContainer>
  )
}
