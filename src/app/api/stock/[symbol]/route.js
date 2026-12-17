// 종목 현재 시세 + 기간별 캔들 API
//
// 현재가:
// GET /api/stock/AAPL
//
// 캔들:
// GET /api/stock/AAPL?type=candles&period=1M


const PERIOD_CONFIG = {

  '1D': {
    days: 1,
    resolution: '5',
    fallbackPointCount: 48,
    fallbackInterval: 30 * 60 * 1000,
  },

  '1W': {
    days: 7,
    resolution: '30',
    fallbackPointCount: 56,
    fallbackInterval: 3 * 60 * 60 * 1000,
  },

  '1M': {
    days: 30,
    resolution: 'D',
    fallbackPointCount: 30,
    fallbackInterval: 24 * 60 * 60 * 1000,
  },

  '3M': {
    days: 90,
    resolution: 'D',
    fallbackPointCount: 90,
    fallbackInterval: 24 * 60 * 60 * 1000,
  },

  '6M': {
    days: 180,
    resolution: 'D',
    fallbackPointCount: 180,
    fallbackInterval: 24 * 60 * 60 * 1000,
  },

  '1Y': {
    days: 365,
    resolution: 'D',
    fallbackPointCount: 365,
    fallbackInterval: 24 * 60 * 60 * 1000,
  },

}



export async function GET(request, { params }) {


  const { symbol } = await params


  const normalizedSymbol =
    symbol
      ?.trim()
      .toUpperCase()


  const apiKey =
    process.env.FINNHUB_API_KEY



  const { searchParams } =
    new URL(request.url)



  const type =
    searchParams.get('type') || 'quote'



  if (!normalizedSymbol) {

    return Response.json(
      {
        error: '종목 코드가 없습니다.',
      },
      {
        status: 400,
      }
    )

  }



  if (!apiKey) {

    return Response.json(
      {
        error:
          'FINNHUB_API_KEY가 없습니다.',
      },
      {
        status: 500,
      }
    )

  }



  try {


    if (type === 'candles') {

      return await getCandles({
        symbol: normalizedSymbol,
        apiKey,
        searchParams,
      })

    }



    return await getQuote({
      symbol: normalizedSymbol,
      apiKey,
    })



  } catch (error) {


    console.error(
      '[Stock API 오류]',
      error
    )


    return Response.json(
      {
        error:
          error.message ||
          'API 오류',
        symbol: normalizedSymbol,
      },
      {
        status: 500,
      }
    )

  }

}




// ==============================
// 현재 가격
// ==============================

async function getQuote({
  symbol,
  apiKey,
}) {


  const query =
    new URLSearchParams({

      symbol,

      token:
        apiKey,

    })



  const response =
    await fetch(
      `https://finnhub.io/api/v1/quote?${query}`,
      {
        cache: 'no-store',

        signal:
          AbortSignal.timeout(
            10000
          ),
      }
    )



  if (!response.ok) {

    throw new Error(
      `Finnhub Quote 오류 ${response.status}`
    )

  }



  const data =
    await response.json()



  if (
    typeof data.c !== 'number'
  ) {

    return Response.json(
      {
        error:
          `${symbol} 가격 없음`,
      },
      {
        status: 404,
      }
    )

  }



  return Response.json({

    symbol,

    price:
      Number(data.c),

    change:
      Number(data.d ?? 0),

    changePercent:
      Number(data.dp ?? 0),

    high:
      Number(data.h ?? 0),

    low:
      Number(data.l ?? 0),

    open:
      Number(data.o ?? 0),

    previousClose:
      Number(data.pc ?? 0),


    timestamp:
      data.t
        ? data.t * 1000
        : Date.now(),


    source:
      'finnhub',

  })

}




// ==============================
// 기간별 차트
// ==============================

async function getCandles({
  symbol,
  apiKey,
  searchParams,
}) {


  const requestPeriod =
    searchParams
      .get('period')
      ?.toUpperCase()
    || '1M'



  const period =
    PERIOD_CONFIG[requestPeriod]
      ? requestPeriod
      : '1M'



  const config =
    PERIOD_CONFIG[period]



  const to =
    Math.floor(
      Date.now() / 1000
    )



  const from =
    to -
    config.days *
    24 *
    60 *
    60



  const query =
    new URLSearchParams({

      symbol,

      resolution:
        config.resolution,

      from:
        String(from),

      to:
        String(to),

      token:
        apiKey,

    })



  const response =
    await fetch(
      `https://finnhub.io/api/v1/stock/candle?${query}`,
      {
        cache: 'no-store',

        signal:
          AbortSignal.timeout(
            10000
          ),
      }
    )



  // ⭐ 무료 Finnhub 제한 대응
  if (!response.ok) {


    console.warn(
      `[Finnhub Candle 제한] ${symbol}`
    )


    return Response.json({

      symbol,

      period,

      data:
        createFallbackChartData({
          symbol,
          period,
          config,
        }),


      source:
        'fallback',

      warning:
        'Finnhub Candle API 제한으로 예시 데이터 표시',

    })


  }




  const data =
    await response.json()



  if (
    data.s !== 'ok' ||
    !Array.isArray(data.c)
  ) {

    return Response.json({

      symbol,

      period,

      data: [],

      source:
        'finnhub',

    })

  }



  const chartData =
    data.t.map(
      (timestamp, index) => ({

        timestamp:
          timestamp * 1000,


        date:
          formatDate(
            timestamp * 1000,
            period
          ),


        open:
          Number(data.o[index]),


        high:
          Number(data.h[index]),


        low:
          Number(data.l[index]),


        close:
          Number(data.c[index]),


        volume:
          Number(data.v[index]),


      })
    )



  return Response.json({

    symbol,

    period,

    data:
      chartData,


    source:
      'finnhub',

  })


}




// ==============================
// fallback 데이터
// ==============================

function createFallbackChartData({
  symbol,
  period,
  config,
}) {


  const now =
    Date.now()


  let price =
    150



  return Array.from(
    {
      length:
        config.fallbackPointCount
    },

    (_, index) => {


      price +=
        Math.sin(index / 5)


      const timestamp =
        now -
        (
          config.fallbackPointCount - index
        ) *
        config.fallbackInterval



      return {

        timestamp,


        date:
          formatDate(
            timestamp,
            period
          ),


        open:
          Number(price.toFixed(2)),


        high:
          Number((price + 2).toFixed(2)),


        low:
          Number((price - 2).toFixed(2)),


        close:
          Number(price.toFixed(2)),


        volume:
          1000000,

      }

    }
  )

}





function formatDate(
  timestamp,
  period
) {

  const date =
    new Date(timestamp)


  if (period === '1D') {

    return date.toLocaleTimeString(
      'ko-KR',
      {
        hour: '2-digit',
        minute: '2-digit',
      }
    )

  }


  return date.toLocaleDateString(
    'ko-KR'
  )

}