// Finnhub Symbol Search API
// 사용 예시: GET /api/search?q=Apple

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')?.trim() || ''

    // 검색어가 비어 있으면 API를 호출하지 않음
    if (!query) {
      return Response.json({ results: [] })
    }

    const apiKey = process.env.FINNHUB_API_KEY

    // .env.local에 API 키가 없는 경우
    if (!apiKey) {
      return Response.json(
        {
          results: [],
          error: 'FINNHUB_API_KEY가 설정되지 않았습니다.',
        },
        { status: 500 }
      )
    }

    // Finnhub Symbol Search API 호출
    const response = await fetch(
      `https://finnhub.io/api/v1/search?q=${encodeURIComponent(query)}&token=${apiKey}`,
      {
        cache: 'no-store',
      }
    )

    if (!response.ok) {
      throw new Error(`Finnhub API 요청 실패: ${response.status}`)
    }

    const data = await response.json()

    // 검색 컴포넌트가 사용하는 형태로 변환
    const results = (data.result || [])
      .filter((stock) => {
        return stock.symbol && stock.description
      })
      .slice(0, 15)
      .map((stock) => ({
        symbol: stock.symbol,
        name: stock.description,
        exchange: stock.type || 'US',
      }))

    return Response.json({ results })
  } catch (error) {
    console.error('Finnhub 종목 검색 오류:', error)

    return Response.json(
      {
        results: [],
        error: '종목 검색 중 오류가 발생했습니다.',
      },
      { status: 500 }
    )
  }
}