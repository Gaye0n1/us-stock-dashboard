'use client'

import { useEffect, useRef, useState } from 'react'

const UPDATE_INTERVAL = 30000

function extractStockData(data, symbol) {
  return {
    symbol,

    name:
      data?.name ??
      data?.profile?.name ??
      symbol,

    price: Number(
      data?.price ??
      data?.c ??
      data?.quote?.c ??
      0,
    ),

    change: Number(
      data?.change ??
      data?.d ??
      data?.quote?.d ??
      0,
    ),

    changePercent: Number(
      data?.changePercent ??
      data?.dp ??
      data?.quote?.dp ??
      0,
    ),
  }
}

export default function StockInfo({ symbol }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isRateLimited, setIsRateLimited] =
    useState(false)

  const isFetchingRef = useRef(false)

  useEffect(() => {
    if (!symbol) {
      setData(null)
      setLoading(false)
      setError('')
      setIsRateLimited(false)
      return undefined
    }

    let active = true
    const controller = new AbortController()

    const loadStockInfo = async () => {
      if (isFetchingRef.current) {
        return
      }

      isFetchingRef.current = true

      try {
        if (!data) {
          setLoading(true)
        }

        const response = await fetch(
          `/api/stock/${encodeURIComponent(symbol)}`,
          {
            signal: controller.signal,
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
          `주식 정보 요청 실패: ${response.status}`

        /*
         * API Route가 429를 그대로 반환할 수도 있고,
         * 500 응답에 Finnhub 429 메시지를 담을 수도 있어서
         * 두 경우를 모두 처리한다.
         */
        if (
          response.status === 429 ||
          errorMessage.includes('429')
        ) {
          console.warn(
            `[StockInfo] ${symbol} Finnhub 호출 한도 초과`,
          )

          if (active) {
            setIsRateLimited(true)
            setError('')
          }

          return
        }

        if (!response.ok) {
          throw new Error(errorMessage)
        }

        const stockData = extractStockData(
          result,
          symbol,
        )

        if (
          !Number.isFinite(stockData.price) ||
          stockData.price <= 0
        ) {
          throw new Error(
            `${symbol} 현재가 정보가 없습니다.`,
          )
        }

        if (!active) {
          return
        }

        setData(stockData)
        setError('')
        setIsRateLimited(false)
      } catch (fetchError) {
        if (
          fetchError?.name === 'AbortError' ||
          !active
        ) {
          return
        }

        console.error(
          '[StockInfo] 조회 오류:',
          fetchError,
        )

        /*
         * 이미 정상 데이터가 있으면 카드 내용을 유지하고
         * 콘솔에만 오류를 출력한다.
         */
        if (!data) {
          setError(
            fetchError?.message ||
            '주식 정보를 불러오지 못했습니다.',
          )
        }
      } finally {
        isFetchingRef.current = false

        if (active) {
          setLoading(false)
        }
      }
    }

    setData(null)
    setLoading(true)
    setError('')
    setIsRateLimited(false)

    loadStockInfo()

    const intervalId = window.setInterval(
      loadStockInfo,
      UPDATE_INTERVAL,
    )

    return () => {
      active = false
      controller.abort()
      window.clearInterval(intervalId)
      isFetchingRef.current = false
    }
  }, [symbol])

  if (!symbol) {
    return (
      <section className="rounded-xl border border-stock-border bg-stock-card p-5">
        종목을 선택해주세요.
      </section>
    )
  }

  if (loading && !data) {
    return (
      <section className="animate-pulse rounded-xl border border-stock-border bg-stock-card p-5">
        종목 정보를 불러오는 중...
      </section>
    )
  }

  if (isRateLimited && !data) {
    return (
      <section className="rounded-xl border border-amber-400/40 bg-stock-card p-5">
        <p className="font-semibold text-amber-500">
          Finnhub 호출 제한 대기 중
        </p>

        <p className="mt-2 text-sm text-stock-muted">
          약 30초 후 자동으로 다시 조회합니다.
        </p>
      </section>
    )
  }

  if (error && !data) {
    return (
      <section className="rounded-xl border border-red-400/40 bg-stock-card p-5 text-red-500">
        <p>{error}</p>

        <p className="mt-2 text-xs text-stock-muted">
          잠시 후 자동으로 다시 시도합니다.
        </p>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="rounded-xl border border-stock-border bg-stock-card p-5 text-stock-muted">
        주식 정보를 기다리는 중입니다.
      </section>
    )
  }

  const isPositive = data.change >= 0

  return (
    <section className="rounded-xl border border-stock-border bg-stock-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs text-stock-muted">
              현재가
            </p>

            {isRateLimited && (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                호출 제한 대기
              </span>
            )}
          </div>

          <h2 className="mt-1 text-xl font-bold text-stock-cyan">
            {data.name}
          </h2>

          <p className="mt-1 font-mono text-xs text-stock-muted">
            {symbol}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${isPositive
              ? 'bg-green-500/10 text-green-500'
              : 'bg-red-500/10 text-red-500'
            }`}
        >
          {data.changePercent >= 0 ? '+' : ''}
          {data.changePercent.toFixed(2)}%
        </span>
      </div>

      <div className="mt-4 flex items-end gap-3">
        <p className="font-mono text-3xl font-bold text-stock-light">
          ${data.price.toFixed(2)}
        </p>

        <p
          className={`pb-1 text-sm font-semibold ${isPositive
              ? 'text-green-500'
              : 'text-red-500'
            }`}
        >
          {data.change >= 0 ? '+' : ''}
          {data.change.toFixed(2)}
        </p>
      </div>
    </section>
  )
}