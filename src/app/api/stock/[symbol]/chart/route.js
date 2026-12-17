function generateDummyData(symbol) {
  const now = Date.now()
  const oneMinute = 60 * 1000

  const basePrice =
    symbol === 'AAPL' ? 182 :
      symbol === 'TSLA' ? 250 :
        symbol === 'MSFT' ? 420 :
          150

  return Array.from({ length: 60 }, (_, index) => {
    const time = now - (59 - index) * oneMinute
    const noise = (Math.random() - 0.5) * 3

    return {
      time: new Date(time).toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      price: Number(
        (basePrice + noise + index * 0.05).toFixed(2)
      ),
    }
  })
}

export async function GET(request, { params }) {
  try {
    const { symbol } = await params
    const normalizedSymbol = symbol?.toUpperCase() || 'AAPL'

    return Response.json({
      symbol: normalizedSymbol,
      data: generateDummyData(normalizedSymbol),
      source: 'dummy',
    })
  } catch (error) {
    console.error('[chart route error]', error)

    return Response.json(
      {
        error: error.message,
        data: [],
      },
      { status: 500 }
    )
  }
}