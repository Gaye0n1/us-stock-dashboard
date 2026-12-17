"use client";

import { useEffect, useMemo, useState } from "react";

import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const PERIODS = [
    { label: "1일", value: "1D" },
    { label: "1주", value: "1W" },
    { label: "1개월", value: "1M" },
    { label: "3개월", value: "3M" },
    { label: "6개월", value: "6M" },
    { label: "1년", value: "1Y" },
];

export default function StockPriceChart({
    symbol,
    currency = "USD",
}) {
    const [period, setPeriod] = useState("1M");
    const [chartData, setChartData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!symbol) {
            setChartData([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        async function fetchHistory() {
            try {
                setLoading(true);
                setError("");

                const normalizedSymbol = symbol
                    .trim()
                    .toUpperCase();

                const params = new URLSearchParams({
                    type: "candles",
                    period,
                });

                const response = await fetch(
                    `/api/stock/${encodeURIComponent(
                        normalizedSymbol
                    )}?${params.toString()}`,
                    {
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.error ||
                        result.message ||
                        "기간별 주가 조회에 실패했습니다."
                    );
                }

                setChartData(
                    Array.isArray(result.data)
                        ? result.data
                        : []
                );
            } catch (error) {
                if (error.name === "AbortError") {
                    return;
                }

                console.error(
                    "[StockPriceChart 오류]",
                    error
                );

                setChartData([]);
                setError(
                    error.message ||
                    "주가 데이터를 불러오지 못했습니다."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        fetchHistory();

        return () => {
            controller.abort();
        };
    }, [symbol, period]);

    const summary = useMemo(() => {
        if (chartData.length === 0) {
            return null;
        }

        const firstPrice = Number(
            chartData[0]?.close ?? 0
        );

        const lastPrice = Number(
            chartData[chartData.length - 1]?.close ?? 0
        );

        const change = lastPrice - firstPrice;

        const changePercent =
            firstPrice === 0
                ? 0
                : (change / firstPrice) * 100;

        return {
            price: lastPrice,
            change,
            changePercent,
        };
    }, [chartData]);

    const yAxisDomain = useMemo(() => {
        if (chartData.length === 0) {
            return ["auto", "auto"];
        }

        const prices = chartData
            .map((item) => Number(item.close))
            .filter((value) => Number.isFinite(value));

        if (prices.length === 0) {
            return ["auto", "auto"];
        }

        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const range = max - min;

        const padding =
            range > 0
                ? range * 0.15
                : Math.max(max * 0.01, 1);

        return [
            Math.max(0, min - padding),
            max + padding,
        ];
    }, [chartData]);

    const isRising =
        !summary || summary.change >= 0;

    const chartColor = isRising
        ? "#ef4444"
        : "#3b82f6";

    const gradientId = `stock-gradient-${String(
        symbol || "default"
    ).replace(/[^a-zA-Z0-9]/g, "")}`;

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                <div>
                    <p className="text-sm text-slate-500">
                        기간별 주가
                    </p>

                    <h2 className="mt-1 text-2xl font-bold text-slate-900">
                        {symbol
                            ? symbol.toUpperCase()
                            : "종목을 선택해 주세요"}
                    </h2>

                    {summary && (
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                            <strong className="text-2xl text-slate-900">
                                {formatCurrency(
                                    summary.price,
                                    currency
                                )}
                            </strong>

                            <span
                                className={
                                    isRising
                                        ? "font-semibold text-red-500"
                                        : "font-semibold text-blue-500"
                                }
                            >
                                {summary.change >= 0
                                    ? "+"
                                    : ""}
                                {summary.change.toFixed(2)}
                                {" ("}
                                {summary.changePercent >= 0
                                    ? "+"
                                    : ""}
                                {summary.changePercent.toFixed(
                                    2
                                )}
                                %)
                            </span>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    {PERIODS.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            onClick={() =>
                                setPeriod(item.value)
                            }
                            disabled={
                                loading ||
                                !symbol
                            }
                            className={
                                period === item.value
                                    ? "rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                                    : "rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                            }
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-6 h-[360px]">
                {!symbol && (
                    <ChartMessage>
                        종목을 선택하면 주가 차트가
                        표시됩니다.
                    </ChartMessage>
                )}

                {symbol && loading && (
                    <ChartMessage>
                        주가 데이터를 불러오는 중입니다.
                    </ChartMessage>
                )}

                {symbol &&
                    !loading &&
                    error && (
                        <ChartMessage>
                            <span className="text-red-500">
                                {error}
                            </span>
                        </ChartMessage>
                    )}

                {symbol &&
                    !loading &&
                    !error &&
                    chartData.length === 0 && (
                        <ChartMessage>
                            표시할 주가 데이터가 없습니다.
                        </ChartMessage>
                    )}

                {symbol &&
                    !loading &&
                    !error &&
                    chartData.length > 0 && (
                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <AreaChart
                                data={chartData}
                                margin={{
                                    top: 10,
                                    right: 20,
                                    bottom: 5,
                                    left: 10,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id={gradientId}
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor={
                                                chartColor
                                            }
                                            stopOpacity={
                                                0.35
                                            }
                                        />

                                        <stop
                                            offset="95%"
                                            stopColor={
                                                chartColor
                                            }
                                            stopOpacity={
                                                0.03
                                            }
                                        />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e2e8f0"
                                />

                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={25}
                                    tick={{
                                        fontSize: 12,
                                        fill: "#64748b",
                                    }}
                                />

                                <YAxis
                                    domain={yAxisDomain}
                                    axisLine={false}
                                    tickLine={false}
                                    width={75}
                                    tick={{
                                        fontSize: 12,
                                        fill: "#64748b",
                                    }}
                                    tickFormatter={(
                                        value
                                    ) =>
                                        formatAxisPrice(
                                            value,
                                            currency
                                        )
                                    }
                                />

                                <Tooltip
                                    content={
                                        <StockTooltip
                                            currency={
                                                currency
                                            }
                                        />
                                    }
                                />

                                <Area
                                    type="monotone"
                                    dataKey="close"
                                    name="종가"
                                    stroke={chartColor}
                                    strokeWidth={2.5}
                                    fill={`url(#${gradientId})`}
                                    dot={false}
                                    activeDot={{
                                        r: 5,
                                        strokeWidth: 2,
                                    }}
                                    isAnimationActive={
                                        true
                                    }
                                    animationDuration={
                                        500
                                    }
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
            </div>
        </section>
    );
}

function ChartMessage({ children }) {
    return (
        <div className="flex h-full items-center justify-center text-sm text-slate-500">
            {children}
        </div>
    );
}

function StockTooltip({
    active,
    payload,
    label,
    currency,
}) {
    if (
        !active ||
        !Array.isArray(payload) ||
        payload.length === 0
    ) {
        return null;
    }

    const stock = payload[0]?.payload;

    if (!stock) {
        return null;
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
            <p className="text-xs text-slate-500">
                {label || stock.date}
            </p>

            <p className="mt-2 font-bold text-slate-900">
                종가:{" "}
                {formatCurrency(
                    stock.close,
                    currency
                )}
            </p>

            <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p>
                    시가:{" "}
                    {formatCurrency(
                        stock.open,
                        currency
                    )}
                </p>

                <p>
                    고가:{" "}
                    {formatCurrency(
                        stock.high,
                        currency
                    )}
                </p>

                <p>
                    저가:{" "}
                    {formatCurrency(
                        stock.low,
                        currency
                    )}
                </p>

                <p>
                    거래량:{" "}
                    {Number(
                        stock.volume ?? 0
                    ).toLocaleString()}
                </p>
            </div>
        </div>
    );
}

function formatCurrency(value, currency) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
        return "-";
    }

    return new Intl.NumberFormat(
        currency === "KRW"
            ? "ko-KR"
            : "en-US",
        {
            style: "currency",
            currency,
            maximumFractionDigits:
                currency === "KRW" ? 0 : 2,
        }
    ).format(numericValue);
}

function formatAxisPrice(value, currency) {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
        return "";
    }

    if (currency === "KRW") {
        return numericValue.toLocaleString(
            "ko-KR",
            {
                maximumFractionDigits: 0,
            }
        );
    }

    return `$${numericValue.toFixed(0)}`;
}