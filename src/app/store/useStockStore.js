import { create } from 'zustand'
import { persist } from 'zustand/middleware'

function normalizeSymbol(symbol) {
  return String(symbol || '')
    .trim()
    .toUpperCase()
}

function extractPrice(data) {
  const price = Number(
    data?.price ??
    data?.c ??
    data?.quote?.c ??
    0
  )

  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {
    return 0
  }

  return Number(price.toFixed(2))
}

const useStockStore = create(
  persist(
    (set, get) => ({
      theme: 'dark',

      toggleTheme: () =>
        set((state) => ({
          theme:
            state.theme === 'dark'
              ? 'light'
              : 'dark',
        })),

      watchlist: [
        'AAPL',
        'TSLA',
        'MSFT',
      ],

      selectedSymbol: 'AAPL',

      prices: {},

      loading: false,

      error: null,

      portfolio: {
        AAPL: {
          qty: 10,
          avgPrice: 170.5,
        },
      },

      selectSymbol: (symbol) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        if (!normalizedSymbol) {
          return
        }

        set({
          selectedSymbol: normalizedSymbol,
        })
      },

      addToWatchlist: (symbol) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        if (!normalizedSymbol) {
          return
        }

        const {
          watchlist,
          fetchPrice,
        } = get()

        if (
          watchlist.includes(
            normalizedSymbol
          )
        ) {
          return
        }

        set({
          watchlist: [
            ...watchlist,
            normalizedSymbol,
          ],
        })

        fetchPrice(normalizedSymbol)
      },

      removeFromWatchlist: (symbol) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        set((state) => {
          const nextPrices = {
            ...state.prices,
          }

          delete nextPrices[
            normalizedSymbol
          ]

          return {
            watchlist:
              state.watchlist.filter(
                (item) =>
                  item !==
                  normalizedSymbol
              ),

            prices: nextPrices,
          }
        })
      },

      setPrice: (symbol, price) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        const normalizedPrice =
          Number(price)

        if (
          !normalizedSymbol ||
          !Number.isFinite(
            normalizedPrice
          ) ||
          normalizedPrice <= 0
        ) {
          return
        }

        set((state) => ({
          prices: {
            ...state.prices,

            [normalizedSymbol]:
              Number(
                normalizedPrice.toFixed(
                  2
                )
              ),
          },
        }))
      },

      fetchPrice: async (symbol) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        if (!normalizedSymbol) {
          return null
        }

        const response = await fetch(
          `/api/stock/${encodeURIComponent(
            normalizedSymbol
          )}`,
          {
            cache: 'no-store',
          }
        )

        const data =
          await response.json()

        if (!response.ok) {
          throw new Error(
            data?.error ||
            `${normalizedSymbol} 시세 조회 실패`
          )
        }

        const currentPrice =
          extractPrice(data)

        if (!currentPrice) {
          throw new Error(
            `${normalizedSymbol} 현재가 정보가 없습니다.`
          )
        }

        set((state) => ({
          prices: {
            ...state.prices,
            [normalizedSymbol]:
              currentPrice,
          },
        }))

        return currentPrice
      },

      fetchAllPrices: async () => {
        const {
          watchlist,
          fetchPrice,
        } = get()

        if (!watchlist.length) {
          return
        }

        set({
          loading: true,
          error: null,
        })

        const results =
          await Promise.allSettled(
            watchlist.map((symbol) =>
              fetchPrice(symbol)
            )
          )

        const failedSymbols = results
          .map((result, index) => ({
            result,
            symbol: watchlist[index],
          }))
          .filter(
            ({ result }) =>
              result.status ===
              'rejected'
          )
          .map(
            ({ symbol }) => symbol
          )

        set({
          loading: false,

          error: failedSymbols.length
            ? `${failedSymbols.join(', ')} 시세 조회 실패`
            : null,
        })
      },

      buyStock: (
        symbol,
        quantity,
        price
      ) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        const qty = Number(quantity)
        const buyPrice = Number(price)

        if (
          !normalizedSymbol ||
          !Number.isFinite(qty) ||
          !Number.isFinite(buyPrice) ||
          qty <= 0 ||
          buyPrice <= 0
        ) {
          return
        }

        set((state) => {
          const existing =
            state.portfolio[
            normalizedSymbol
            ]

          if (!existing) {
            return {
              portfolio: {
                ...state.portfolio,

                [normalizedSymbol]: {
                  qty,
                  avgPrice: buyPrice,
                },
              },
            }
          }

          const totalQuantity =
            Number(existing.qty) + qty

          const totalCost =
            Number(existing.qty) *
            Number(
              existing.avgPrice
            ) +
            qty * buyPrice

          return {
            portfolio: {
              ...state.portfolio,

              [normalizedSymbol]: {
                qty: totalQuantity,

                avgPrice:
                  totalCost /
                  totalQuantity,
              },
            },
          }
        })
      },

      sellStock: (
        symbol,
        quantity
      ) => {
        const normalizedSymbol =
          normalizeSymbol(symbol)

        const qty = Number(quantity)

        if (
          !normalizedSymbol ||
          !Number.isFinite(qty) ||
          qty <= 0
        ) {
          return
        }

        set((state) => {
          const existing =
            state.portfolio[
            normalizedSymbol
            ]

          if (!existing) {
            return state
          }

          const remainingQuantity =
            Number(existing.qty) - qty

          if (
            remainingQuantity <= 0
          ) {
            const nextPortfolio = {
              ...state.portfolio,
            }

            delete nextPortfolio[
              normalizedSymbol
            ]

            return {
              portfolio:
                nextPortfolio,
            }
          }

          return {
            portfolio: {
              ...state.portfolio,

              [normalizedSymbol]: {
                ...existing,
                qty:
                  remainingQuantity,
              },
            },
          }
        })
      },
    }),

    {
      name: 'stock-dashboard',

      partialize: (state) => ({
        theme: state.theme,
        watchlist: state.watchlist,

        selectedSymbol:
          state.selectedSymbol,

        portfolio:
          state.portfolio,
      }),
    }
  )
)

export default useStockStore