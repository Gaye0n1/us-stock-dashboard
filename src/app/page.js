'use client'

import { Suspense, useState } from 'react'

import StockSearch from './components/StockSearch'
import WatchlistPanel from './components/WatchlistPanel'
import PortfolioPanel from './components/PortfolioPanel'
import StockInfo from './components/StockInfo'
import StockChart from './components/StockChart'
import StockHistoryChart from './components/StockHistoryChart'
import StockTicker from './components/StockTicker'

function CardSkeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl border
                  border-stock-border bg-stock-card
                  ${className}`}
    />
  )
}

export default function DashboardPage() {
  const [selectedStock, setSelectedStock] = useState({
    symbol: 'AAPL',
    name: 'Apple',
    exchange: 'NASDAQ',
    currency: 'USD',
  })

  const handleStockSelect = (stock) => {
    if (!stock?.symbol) {
      return
    }

    setSelectedStock({
      symbol: stock.symbol.trim().toUpperCase(),
      name: stock.name || stock.symbol,
      exchange: stock.exchange || '',
      currency: stock.currency || 'USD',
    })
  }

  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4">
      <StockTicker />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
        <aside className="space-y-3">
          <StockSearch onSelectStock={handleStockSelect} />
          <WatchlistPanel />
          <PortfolioPanel />
        </aside>

        <section className="space-y-4">
          <div
            className="rounded-xl border border-stock-border
                       bg-stock-card px-4 py-3"
          >
            <p className="text-xs text-gray-500 dark:text-stock-muted">
              현재 조회 종목
            </p>

            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-bold text-stock-cyan">
                {selectedStock.symbol}
              </h2>

              <span className="text-sm text-gray-500 dark:text-stock-muted">
                {selectedStock.name}
              </span>

              {selectedStock.exchange && (
                <span
                  className="rounded bg-gray-100 px-2 py-0.5
                             text-xs text-gray-500
                             dark:bg-[#0a192f]
                             dark:text-stock-muted"
                >
                  {selectedStock.exchange}
                </span>
              )}
            </div>
          </div>

          <Suspense
            key={`stock-info-${selectedStock.symbol}`}
            fallback={<CardSkeleton className="h-40" />}
          >
            <StockInfo symbol={selectedStock.symbol} />
          </Suspense>

          <StockChart symbol={selectedStock.symbol} />

          <StockHistoryChart
            symbol={selectedStock.symbol}
            currency={selectedStock.currency}
          />
        </section>
      </div>
    </main>
  )
}