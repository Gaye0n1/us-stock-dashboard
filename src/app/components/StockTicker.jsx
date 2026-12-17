'use client'

import { useEffect, useRef, useState } from 'react'

const SYMBOLS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN']

// 재연결 시 백오프(ms). 계속 실패하면 마지막 값(15초) 유지.
const RECONNECT_DELAYS = [1000, 2000, 5000, 10000, 15000]

export default function StockTicker() {
    const [prices, setPrices] = useState({})
    const [connectionStatus, setConnectionStatus] =
        useState('connecting') // connecting | open | closed | error

    const previousPrices = useRef({})
    const wsRef = useRef(null)
    const reconnectAttemptRef = useRef(0)
    const reconnectTimerRef = useRef(null)

    useEffect(() => {
        let alive = true

        const apiKey =
            process.env.NEXT_PUBLIC_FINNHUB_API_KEY

        if (!apiKey) {
            console.error(
                '[StockTicker] NEXT_PUBLIC_FINNHUB_API_KEY가 설정되지 않았습니다.',
            )
            setConnectionStatus('error')
            return undefined
        }

        // 등락률(dp)은 체결 스트림에 없으므로
        // 최초 1회 REST로 스냅샷을 받아 기준값을 채워둔다.
        const loadInitialSnapshot = async () => {
            const results = await Promise.allSettled(
                SYMBOLS.map(async (symbol) => {
                    const response = await fetch(
                        `/api/stock/${encodeURIComponent(symbol)}`,
                        { cache: 'no-store' },
                    )

                    const data = await response.json()

                    if (!response.ok) {
                        throw new Error(
                            data?.error ||
                            `${symbol} 스냅샷 조회 실패`,
                        )
                    }

                    return { symbol, data }
                }),
            )

            if (!alive) {
                return
            }

            setPrices((currentPrices) => {
                const nextPrices = { ...currentPrices }

                results.forEach((result) => {
                    if (result.status !== 'fulfilled') {
                        return
                    }

                    const { symbol, data } = result.value

                    const price = Number(
                        data?.price ?? data?.c ?? 0,
                    )

                    if (!Number.isFinite(price) || price <= 0) {
                        return
                    }

                    previousPrices.current[symbol] = price

                    nextPrices[symbol] = {
                        price,
                        changePercent: Number(
                            data?.changePercent ?? data?.dp ?? 0,
                        ),
                        direction: 'same',
                    }
                })

                return nextPrices
            })
        }

        const connect = () => {
            if (!alive) {
                return
            }

            setConnectionStatus('connecting')

            const ws = new WebSocket(
                `wss://ws.finnhub.io?token=${apiKey}`,
            )

            wsRef.current = ws

            ws.onopen = () => {
                if (!alive) {
                    return
                }

                reconnectAttemptRef.current = 0
                setConnectionStatus('open')

                SYMBOLS.forEach((symbol) => {
                    ws.send(
                        JSON.stringify({
                            type: 'subscribe',
                            symbol,
                        }),
                    )
                })
            }

            ws.onmessage = (event) => {
                if (!alive) {
                    return
                }

                let payload

                try {
                    payload = JSON.parse(event.data)
                } catch {
                    return
                }

                // ping 메시지 등은 무시, trade 이벤트만 처리
                if (
                    payload?.type !== 'trade' ||
                    !Array.isArray(payload.data)
                ) {
                    return
                }

                setPrices((currentPrices) => {
                    const nextPrices = { ...currentPrices }

                    payload.data.forEach((trade) => {
                        const symbol = trade?.s
                        const price = Number(trade?.p)

                        if (
                            !symbol ||
                            !Number.isFinite(price) ||
                            price <= 0
                        ) {
                            return
                        }

                        const previousPrice =
                            previousPrices.current[symbol]

                        let direction = 'same'

                        if (typeof previousPrice === 'number') {
                            if (price > previousPrice) {
                                direction = 'up'
                            } else if (price < previousPrice) {
                                direction = 'down'
                            }
                        }

                        previousPrices.current[symbol] = price

                        const prevEntry =
                            currentPrices[symbol]

                        nextPrices[symbol] = {
                            price,
                            // 체결 스트림엔 등락률이 없어서
                            // 직전 값을 유지
                            changePercent:
                                prevEntry?.changePercent ?? 0,
                            direction,
                        }
                    })

                    return nextPrices
                })
            }

            ws.onerror = (event) => {
                console.warn(
                    '[StockTicker] WebSocket 오류:',
                    event,
                )
            }

            ws.onclose = () => {
                if (!alive) {
                    return
                }

                setConnectionStatus('closed')

                const attempt = reconnectAttemptRef.current
                const delay =
                    RECONNECT_DELAYS[
                    Math.min(
                        attempt,
                        RECONNECT_DELAYS.length - 1,
                    )
                    ]

                reconnectAttemptRef.current = attempt + 1

                reconnectTimerRef.current =
                    window.setTimeout(connect, delay)
            }
        }

        loadInitialSnapshot()
        connect()

        return () => {
            alive = false

            if (reconnectTimerRef.current) {
                window.clearTimeout(
                    reconnectTimerRef.current,
                )
            }

            const ws = wsRef.current

            if (ws && ws.readyState === WebSocket.OPEN) {
                SYMBOLS.forEach((symbol) => {
                    ws.send(
                        JSON.stringify({
                            type: 'unsubscribe',
                            symbol,
                        }),
                    )
                })
            }

            ws?.close()
            wsRef.current = null
        }
    }, [])

    const statusDotClass =
        connectionStatus === 'open'
            ? 'animate-pulse bg-emerald-400'
            : connectionStatus === 'connecting'
                ? 'animate-pulse bg-amber-400'
                : 'bg-red-400'

    const statusLabel =
        connectionStatus === 'open'
            ? '실시간 연결됨'
            : connectionStatus === 'connecting'
                ? '연결 중...'
                : connectionStatus === 'error'
                    ? 'API 키 오류'
                    : '재연결 시도 중'

    const tickerItems = [
        ...SYMBOLS,
        ...SYMBOLS,
    ]

    return (
        <section
            className="overflow-hidden rounded-xl border border-gray-200 bg-white py-2 dark:border-stock-border dark:bg-stock-card"
            aria-label="주요 종목 실시간 시세 전광판"
        >
            <div className="mb-2 flex items-center justify-between px-4">
                <div className="flex items-center gap-2">
                    <span
                        className={`h-2 w-2 rounded-full ${statusDotClass}`}
                    />

                    <span className="text-xs font-semibold text-gray-500 dark:text-stock-muted">
                        주요 종목 전광판
                    </span>
                </div>

                <span className="text-xs text-gray-400 dark:text-stock-muted">
                    {statusLabel}
                </span>
            </div>

            <div className="ticker-track flex w-max whitespace-nowrap">
                {tickerItems.map(
                    (symbol, index) => {
                        const stock = prices[symbol]

                        const flashClass =
                            stock?.direction === 'up'
                                ? 'price-flash-up'
                                : stock?.direction === 'down'
                                    ? 'price-flash-down'
                                    : ''

                        const changeClass =
                            stock?.changePercent > 0
                                ? 'text-green-500'
                                : stock?.changePercent < 0
                                    ? 'text-red-500'
                                    : 'text-gray-500'

                        return (
                            <div
                                key={`${symbol}-${index}`}
                                className={`mx-2 flex min-w-[220px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2 dark:border-gray-700 ${flashClass}`}
                            >
                                <span className="font-bold text-gray-900 dark:text-white">
                                    {symbol}
                                </span>

                                <span className="font-mono font-semibold text-gray-800 dark:text-gray-100">
                                    {stock
                                        ? `$${stock.price.toFixed(2)}`
                                        : '불러오는 중...'}
                                </span>

                                {stock && (
                                    <span
                                        className={`text-sm font-semibold ${changeClass}`}
                                    >
                                        {stock.changePercent > 0 &&
                                            '▲ '}

                                        {stock.changePercent < 0 &&
                                            '▼ '}

                                        {stock.changePercent > 0
                                            ? '+'
                                            : ''}

                                        {stock.changePercent.toFixed(
                                            2,
                                        )}
                                        %
                                    </span>
                                )}
                            </div>
                        )
                    },
                )}
            </div>
        </section>
    )
}