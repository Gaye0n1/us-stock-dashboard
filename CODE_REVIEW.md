1) AI 코드의 한계/오류 분석

AI에게 기간별 주가 조회(캔들 차트) 기능을 요청했는데, 기존 `/api/stock/[symbol]` 라우트에 같은 기능이 있는지 확인하지 않고 `history` 라우트를 새로 만들었다.

코드를 확인해 보니 기존 라우트에 이미 기간별 주가 조회 기능이 있었고, 새로 만든 `history` 라우트는 실제로 사용하는 곳도 없었다. 또한 `[symbol]` 폴더를 사용하면서도 `params.symbol`이 아니라 쿼리스트링으로 종목 코드를 받아오도록 작성되어 있어 라우트 구조와도 맞지 않았다.

그래서 중복된 `history` 라우트는 삭제하고, 기존 `/api/stock/[symbol]` 라우트만 사용하도록 수정했다. 삭제 후에도 기간별 주가 차트가 정상적으로 동작하는 것을 확인했다.




2) Before & After 코드 비교 및 수정 이유

1. AI가 작성한 코드 (Before)
const response = await fetch(
  `/api/search?q=${encodeURIComponent(debouncedQuery)}`
)


const data = await response.json()
setResults(data)
문제점

검색어가 없어도 API 요청이 실행되었다.

2. 내가 수정한 코드 (After)
const q = debouncedQuery.trim()

if (!q) {
  setResults([])
  setIsLoading(false)
  return
}

const response = await fetch(
  `/api/search?q=${encodeURIComponent(q)}`
)
3. 수정 이유


검색 기능은 `useEffect`가 `debouncedQuery` 값이 바뀔 때마다 실행된다. AI가 작성한 코드는 검색어가 비어 있어도 API를 호출하고 있었기 때문에 불필요한 요청이 계속 발생할 수 있었다.

그래서 `trim()`으로 공백을 제거한 뒤, 입력값이 없으면 `return`하도록 수정해 불필요한 API 호출을 막았다.
