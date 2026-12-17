'use client'

import { useEffect, useState } from 'react'

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import useStockStore from '@/app/store/useStockStore'

function nowLabel() {
  return new Date().toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function extractPrice(data) {
  const price = Number(
    data?.price ??
    data?.c ??
    data?.quote?.c ??
    0,
  )

  if (!Number.isFinite(price) || price <= 0) {
    return 0
  }

  return Number(price.toFixed(2))
}

export default function StockChart({ symbol }) {
  const setPrice = useStockStore(
    (state) => state.setPrice,
  )

  const [chartData, setChartData] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isRateLimited, setIsRateLimited] =
    useState(false)

  useEffect(() => {
    if (!symbol) {
      setChartData([])
      setIsLoading(false)
      setError('')
      return undefined
    }

    let active = true

    const pushPrice = (price) => {
      if (!active || price <= 0) {
        return
      }

      setPrice(symbol, price)

      setChartData((previousData) => {
        const point = {
          time: nowLabel(),
          price,
        }

        return [
          ...previousData.slice(-29),
          point,
        ]
      })
    }

    const fetchCurrentPrice = async () => {
      try {
        const response = await fetch(
          `/api/stock/${encodeURIComponent(symbol)}`,
          {
            cache: 'no-store',
          },
        )

        let result = {}

        try {
          result = await response.json()
        } catch {
          result = {}
        }

        const errorMessage =
          result?.error ||
          `현재가 요청 실패: ${response.status}`

        /*
         * API Route가 Finnhub 429를 그대로 반환할 수도 있고,
         * 500 응답 안에 "429" 문구를 넣어 반환할 수도 있어서
         * 두 경우를 모두 처리한다.
         */
        if (
          response.status === 429 ||
          errorMessage.includes('429')
        ) {
          console.warn(
            `[StockChart] ${symbol} Finnhub 호출 한도 초과`,
          )

          if (active) {
            setIsRateLimited(true)
            setError('')
            setIsLoading(false)
          }

          return
        }

        if (!response.ok) {
          throw new Error(errorMessage)
        }

        const currentPrice = extractPrice(result)

        if (!currentPrice) {
          throw new Error(
            `${symbol} 현재가 정보가 없습니다.`,
          )
        }

        if (!active) {
          return
        }

        pushPrice(currentPrice)
        setError('')
        setIsRateLimited(false)
      } catch (fetchError) {
        if (!active) {
          return
        }

        console.error(
          '[StockChart] 조회 오류:',
          fetchError,
        )

        setError(
          fetchError?.message ||
          '현재가를 불러오지 못했습니다.',
        )
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    setChartData([])
    setIsLoading(true)
    setError('')
    setIsRateLimited(false)

    fetchCurrentPrice()

    // Finnhub 호출 제한 보호: 30초마다 갱신
    const intervalId = window.setInterval(
      fetchCurrentPrice,
      30000,
    )

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [symbol, setPrice])

  const lastPrice =
    chartData[chartData.length - 1]?.price ?? 0

  const firstPrice =
    chartData[0]?.price ?? lastPrice

  const isUp = lastPrice >= firstPrice

  const priceValues = chartData
    .map((item) => Number(item.price))
    .filter((price) => Number.isFinite(price))

  const minPrice =
    priceValues.length > 0
      ? Math.min(...priceValues)
      : 0

  const maxPrice =
    priceValues.length > 0
      ? Math.max(...priceValues)
      : 0

  const priceRange = maxPrice - minPrice

  const yAxisPadding =
    priceRange === 0
      ? Math.max(lastPrice * 0.003, 0.5)
      : Math.max(priceRange * 0.25, 0.1)

  const yAxisDomain =
    priceValues.length > 0
      ? [
        Math.max(0, minPrice - yAxisPadding),
        maxPrice + yAxisPadding,
      ]
      : ['auto', 'auto']

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-stock-border dark:bg-stock-card">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-stock-cyan">
            {symbol || '종목 미선택'}
          </h3>

          <span className="font-mono text-2xl font-bold text-gray-900 dark:text-white">
            {lastPrice > 0
              ? `$${lastPrice.toFixed(2)}`
              : '--'}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-stock-muted">
          <span
            className={`h-2 w-2 rounded-full ${isRateLimited
                ? 'bg-amber-400'
                : 'bg-emerald-400'
              }`}
          />

          <span>
            {isRateLimited
              ? '호출 제한 대기'
              : '30초 갱신'}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-60 items-center justify-center text-gray-500 dark:text-stock-muted">
          차트 로딩 중...
        </div>
      ) : error && chartData.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center gap-2 text-red-500">
          <p>{error}</p>

          <p className="text-xs text-gray-500 dark:text-stock-muted">
            잠시 후 자동으로 다시 시도합니다.
          </p>
        </div>
      ) : isRateLimited &&
        chartData.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center gap-2 text-gray-500 dark:text-stock-muted">
          <p>Finnhub 호출 한도를 초과했습니다.</p>

          <p className="text-xs">
            잠시 후 30초 간격으로 다시 조회합니다.
          </p>
        </div>
      ) : chartData.length === 0 ? (
        <div className="flex h-60 items-center justify-center text-gray-500 dark:text-stock-muted">
          현재가 데이터를 기다리는 중입니다.
        </div>
      ) : (
        <ResponsiveContainer
          width="100%"
          height={240}
        >
          <LineChart
            data={chartData}
            margin={{
              top: 10,
              right: 15,
              bottom: 5,
              left: 5,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#0f346055"
            />

            <XAxis
              dataKey="time"
              interval="preserveStartEnd"
              minTickGap={45}
              tick={{
                fontSize: 10,
                fill: '#8892b0',
              }}
            />

            <YAxis
              domain={yAxisDomain}
              allowDataOverflow
              width={70}
              tick={{
                fontSize: 10,
                fill: '#8892b0',
              }}
              tickFormatter={(value) =>
                `$${Number(value).toFixed(2)}`
              }
            />

            <Tooltip
              formatter={(value) => [
                `$${Number(value).toFixed(2)}`,
                '현재가',
              ]}
              contentStyle={{
                background: '#0d2137',
                border: '1px solid #0f3460',
                borderRadius: 8,
                fontSize: 13,
              }}
              labelStyle={{
                color: '#8892b0',
              }}
              itemStyle={{
                color: '#64ffda',
              }}
            />

            <Line
              type="linear"
              dataKey="price"
              stroke={
                isUp ? '#64ffda' : '#e94560'
              }
              strokeWidth={2}
              dot={{
                r: 3,
              }}
              activeDot={{
                r: 5,
              }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}