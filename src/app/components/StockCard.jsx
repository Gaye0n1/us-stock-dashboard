'use client'

import useStockStore from '@/app/store/useStockStore'

function formatPrice(value) {
  const price = Number(value)

  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return '--'
  }

  return `$${price.toFixed(2)}`
}

export default function StockCard({
  symbol,
}) {
  const selectedSymbol = useStockStore(
    (state) => state.selectedSymbol
  )

  const price = useStockStore(
    (state) => state.prices[symbol]
  )

  const loading = useStockStore(
    (state) => state.loading
  )

  const selectSymbol = useStockStore(
    (state) => state.selectSymbol
  )

  const removeFromWatchlist =
    useStockStore(
      (state) =>
        state.removeFromWatchlist
    )

  const buyStock = useStockStore(
    (state) => state.buyStock
  )

  const isSelected =
    selectedSymbol === symbol

  const currentPrice =
    Number(price) || 0

  return (
    <div
      onClick={() =>
        selectSymbol(symbol)
      }
      className={`
        cursor-pointer rounded-xl border
        bg-white p-4 transition-all
        dark:bg-stock-card
        ${isSelected
          ? 'border-stock-cyan shadow-sm'
          : 'border-gray-200 hover:border-stock-cyan/50 dark:border-stock-border'
        }
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <strong className="font-mono text-lg text-gray-900 dark:text-stock-light">
            {symbol}
          </strong>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500 dark:text-stock-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            5초 갱신
          </div>
        </div>

        <button
          type="button"
          aria-label={`${symbol} 관심종목 삭제`}
          onClick={(event) => {
            event.stopPropagation()

            removeFromWatchlist(
              symbol
            )
          }}
          className="text-sm text-stock-red hover:opacity-70"
        >
          ✕
        </button>
      </div>

      <div className="mt-4">
        <div className="text-xs text-gray-500 dark:text-stock-muted">
          현재가
        </div>

        {loading && !currentPrice ? (
          <div className="mt-2 h-8 w-32 animate-pulse rounded bg-gray-200 dark:bg-stock-border" />
        ) : (
          <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-stock-light">
            {formatPrice(currentPrice)}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()

          if (currentPrice > 0) {
            buyStock(
              symbol,
              1,
              currentPrice
            )
          }
        }}
        disabled={currentPrice <= 0}
        className="mt-4 w-full rounded-lg border border-stock-cyan/40 bg-stock-cyan/10 py-2 text-xs text-stock-cyan transition-colors hover:bg-stock-cyan/20 disabled:cursor-not-allowed disabled:opacity-40"
      >
        ＋1주 매수
      </button>
    </div>
  )
}