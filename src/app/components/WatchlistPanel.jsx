'use client'

import { useEffect } from 'react'

import useStockStore from '@/app/store/useStockStore'

import StockCard from './StockCard'

export default function WatchlistPanel() {
  const watchlist = useStockStore(
    (state) => state.watchlist
  )

  const fetchAllPrices = useStockStore(
    (state) => state.fetchAllPrices
  )

  useEffect(() => {
    fetchAllPrices()

    const intervalId =
      window.setInterval(() => {
        fetchAllPrices()
      }, 5000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [fetchAllPrices])

  return (
    <div className="p-2">
      <h2 className="mb-2 px-2 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-stock-muted">
        관심종목 ({watchlist.length})
      </h2>

      <div className="space-y-2">
        {watchlist.map((symbol) => (
          <StockCard
            key={symbol}
            symbol={symbol}
          />
        ))}
      </div>
    </div>
  )
}