'use client'

import useStockStore from '@/app/store/useStockStore'

function getValidPrice(
  value,
  fallback
) {
  const price = Number(value)
  const fallbackPrice =
    Number(fallback)

  if (
    Number.isFinite(price) &&
    price > 0
  ) {
    return price
  }

  if (
    Number.isFinite(fallbackPrice) &&
    fallbackPrice > 0
  ) {
    return fallbackPrice
  }

  return 0
}

function formatMoney(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return '$0.00'
  }

  return `$${number.toFixed(2)}`
}

export default function PortfolioPanel() {
  const portfolio = useStockStore(
    (state) => state.portfolio
  )

  const prices = useStockStore(
    (state) => state.prices
  )

  const sellStock = useStockStore(
    (state) => state.sellStock
  )

  const rows = Object.entries(
    portfolio
  ).map(([symbol, holding]) => {
    const quantity =
      Number(holding.qty) || 0

    const averagePrice =
      Number(holding.avgPrice) || 0

    const currentPrice =
      getValidPrice(
        prices[symbol],
        averagePrice
      )

    const marketValue =
      currentPrice * quantity

    const cost =
      averagePrice * quantity

    const pnl =
      marketValue - cost

    const pnlPercent =
      cost > 0
        ? (pnl / cost) * 100
        : 0

    return {
      symbol,
      quantity,
      averagePrice,
      currentPrice,
      marketValue,
      cost,
      pnl,
      pnlPercent,
    }
  })

  const totalValue = rows.reduce(
    (sum, row) =>
      sum + row.marketValue,
    0
  )

  const totalCost = rows.reduce(
    (sum, row) =>
      sum + row.cost,
    0
  )

  const totalPnl =
    totalValue - totalCost

  const totalPnlPercent =
    totalCost > 0
      ? (totalPnl / totalCost) *
      100
      : 0

  const isTotalUp =
    totalPnl >= 0

  return (
    <div className="p-2">
      <h2 className="mb-2 px-2 text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-stock-muted">
        내 포트폴리오
      </h2>

      <div className="mb-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-stock-border dark:bg-stock-card">
        <div className="text-xs text-gray-500 dark:text-stock-muted">
          총 평가금액
        </div>

        <div className="mt-1 font-mono text-xl font-bold text-gray-900 dark:text-stock-light">
          {formatMoney(totalValue)}
        </div>

        <div
          className={`mt-1 text-sm ${isTotalUp
              ? 'text-emerald-600 dark:text-stock-green'
              : 'text-stock-red'
            }`}
        >
          {isTotalUp ? '+' : ''}
          {formatMoney(totalPnl)}
          {' '}
          ({isTotalUp ? '+' : ''}
          {totalPnlPercent.toFixed(2)}
          %)
        </div>
      </div>

      {rows.length === 0 && (
        <p className="px-2 text-sm text-gray-500 dark:text-stock-muted">
          보유 종목이 없습니다.
        </p>
      )}

      <div className="space-y-2">
        {rows.map((row) => {
          const isUp =
            row.pnl >= 0

          const pnlColor = isUp
            ? 'text-emerald-600 dark:text-stock-green'
            : 'text-stock-red'

          const hasCurrentPrice =
            Number(
              prices[row.symbol]
            ) > 0

          return (
            <div
              key={row.symbol}
              className="rounded-lg border border-gray-200 bg-white p-3 dark:border-stock-border dark:bg-stock-card"
            >
              <div className="flex items-start justify-between">
                <div>
                  <strong className="text-gray-900 dark:text-stock-light">
                    {row.symbol}
                  </strong>

                  <p className="mt-1 text-[11px] text-gray-500 dark:text-stock-muted">
                    {hasCurrentPrice
                      ? '현재 시세 반영'
                      : '평균 매수가 기준'}
                  </p>
                </div>

                <span
                  className={`text-sm font-medium ${pnlColor}`}
                >
                  {isUp ? '+' : ''}
                  {row.pnlPercent.toFixed(
                    2
                  )}
                  %
                </span>
              </div>

              <div className="mt-3 text-xs text-gray-500 dark:text-stock-muted">
                {row.quantity}주 · 평균{' '}
                {formatMoney(
                  row.averagePrice
                )}{' '}
                · 현재{' '}
                {formatMoney(
                  row.currentPrice
                )}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-gray-500 dark:text-stock-muted">
                    평가금액
                  </p>

                  <p className="font-mono text-sm font-semibold text-gray-900 dark:text-stock-light">
                    {formatMoney(
                      row.marketValue
                    )}
                  </p>
                </div>

                <div className="text-right">
                  <p
                    className={`text-sm font-medium ${pnlColor}`}
                  >
                    {isUp ? '+' : ''}
                    {formatMoney(
                      row.pnl
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      sellStock(
                        row.symbol,
                        row.quantity
                      )
                    }
                    className="mt-1 rounded border border-stock-red px-2.5 py-0.5 text-[11px] text-stock-red hover:bg-stock-red/10"
                  >
                    전량 매도
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}