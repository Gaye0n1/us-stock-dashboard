1) 프롬프트 작성 이력(최소3개)

1. 입력값이 바뀔 때마다 바로 실행되지 않고, 타이핑이 멈춘 뒤 400ms 후에만 값을 갱신해서 반환하는 useDebounce 커스텀 훅 예제 작성해줘
AI 답변 요약: value와 delay를 인자로 받아서, setTimeout으로 delay 이후에만 debouncedValue를 갱신하고, useEffect cleanup에서 clearTimeout으로 이전 타이머를 정리하는 useDebounce 훅을 제안함.


2. 관심종목에 추가한 주식이 새로고침하면 사라져, 새로고침해도 그대로 남아 있게 만들고 싶어. Zustand를 사용해서 관심종목과 테마만 저장하고, 같은 종목은 두 번 추가되지 않게 만들어줘
AI 답변 요약: zustand의 persist 미들웨어로 스토어를 감싸고, addToWatchlist에서 watchlist.includes()로 중복 여부를 확인한 뒤에만 추가하도록 하는 코드를 제안함.


3. api key가 프론트에 그대로 보이면 안될 거 같은데 .env.local에 넣고 next api route로 감싸서, finnhub 현재가랑 등락폭·등락률·고가저가시가·전일종가 받아오게 해줘
AI 답변 요약: FINNHUB_API_KEY를 .env.local에 넣고 클라이언트에는 노출되지 않는 서버 전용 환경변수로 설정한 뒤, Next.js API Route(/api/stock/[symbol])에서만 이 키로 Finnhub API를 호출하고, 필요한 가격 정보(price, change, changePercent, high, low, open, previousClose)만 가공해서 클라이언트에 반환하는 라우트 코드를 제안함.



2) 프롬프트 재작성 이력
최조 프롬프트: 종목 카드들이 옆으로 계속 흘러가는 것처럼 보이게 만들어줘
이랬더니 전광판이 넘어가는 속도가 너무 빨라 잘 볼 수 없어서 재작성 하였다

재작성 프롬프트: 전광판이 너무 빠르지 않게 움직이고, 마우스를 올리면 잠깐 멈추도록 수정해줘
