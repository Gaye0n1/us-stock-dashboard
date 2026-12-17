// ── STEP 4c: 검색 (Tailwind + useDebounce) ──
'use client'

import { useEffect, useRef, useState } from 'react'
import useStockStore from '@/app/store/useStockStore'
import useDebounce from '@/app/hooks/useDebounce'

export default function StockSearch({ onSelectStock }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const inputRef = useRef(null)

  const addToWatchlist = useStockStore(
    (state) => state.addToWatchlist
  )

  // 사용자가 입력을 멈춘 뒤 400ms 후 검색 실행
  const debouncedQuery = useDebounce(query, 400)

  useEffect(() => {
    const searchStocks = async () => {
      const q = debouncedQuery.trim()

      if (!q) {
        setResults([])
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)

        const response = await fetch(
          `/api/search?q=${encodeURIComponent(q)}`
        )

        if (!response.ok) {
          throw new Error(
            `검색 API 오류: ${response.status}`
          )
        }

        const data = await response.json()

        console.log('검색 응답:', data)

        // API가 배열 또는 { results: [] } 형태로 반환해도 처리
        const normalizedResults = Array.isArray(data)
          ? data
          : Array.isArray(data.results)
            ? data.results
            : []

        setResults(normalizedResults)
      } catch (error) {
        console.error('종목 검색 오류:', error)
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }

    searchStocks()
  }, [debouncedQuery])

  const handleChange = (event) => {
    setQuery(event.target.value)
  }

  const handleSelect = (stock) => {
    const symbol = stock?.symbol
      ?.trim()
      .toUpperCase()

    if (!symbol) {
      return
    }

    // 관심종목에 추가
    addToWatchlist(symbol)

    // page.js에 선택한 종목 전달
    onSelectStock?.({
      symbol,
      name: stock.name || symbol,
      exchange: stock.exchange || '',
      currency: stock.currency || 'USD',
    })

    setQuery('')
    setResults([])

    inputRef.current?.focus()
  }

  return (
    <div className="relative p-2">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={handleChange}
        placeholder="종목 검색 (예: Apple, AAPL)"
        autoComplete="off"
        className="w-full rounded-lg border border-gray-300
                   bg-white px-3 py-2 text-sm text-gray-900
                   dark:border-stock-border dark:bg-[#0a192f]
                   dark:text-stock-light"
      />

      {isLoading && query.trim() && (
        <div
          className="absolute left-2 right-2 top-full z-50 mt-1
                     rounded-lg border border-gray-200 bg-white
                     px-3 py-2 text-sm text-gray-500 shadow-xl
                     dark:border-stock-border dark:bg-stock-card
                     dark:text-stock-muted"
        >
          검색 중...
        </div>
      )}

      {!isLoading && results.length > 0 && (
        <ul
          className="absolute left-2 right-2 top-full z-50 mt-1
                     list-none rounded-lg border border-gray-200
                     bg-white p-1 shadow-xl
                     dark:border-stock-border dark:bg-stock-card"
        >
          {results.map((result) => (
            <li
              key={`${result.symbol}-${result.exchange || ''}`}
              onClick={() => handleSelect(result)}
              className="flex cursor-pointer items-center
                         justify-between rounded-md px-3 py-2
                         hover:bg-gray-100
                         dark:hover:bg-stock-border"
            >
              <span>
                <strong className="text-stock-cyan">
                  {result.symbol}
                </strong>

                <span
                  className="ml-2 text-xs text-gray-500
                             dark:text-stock-muted"
                >
                  {result.name}
                </span>
              </span>

              <span
                className="rounded bg-gray-100 px-1.5 py-0.5
                           text-[11px] text-gray-500
                           dark:bg-[#0a192f]
                           dark:text-stock-muted"
              >
                {result.exchange || '-'}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!isLoading &&
        debouncedQuery.trim() &&
        results.length === 0 && (
          <div
            className="absolute left-2 right-2 top-full z-50 mt-1
                       rounded-lg border border-gray-200 bg-white
                       px-3 py-2 text-sm text-gray-500 shadow-xl
                       dark:border-stock-border dark:bg-stock-card
                       dark:text-stock-muted"
          >
            검색 결과가 없습니다.
          </div>
        )}
    </div>
  )
}