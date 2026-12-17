1) 코드 지여도 지표
AI를 활용한 부분
- 화면 디자인(Tailwind CSS)
- 차트 기본 예제
- API 요청 및 응답 기본 구조

직접 구현 및 수정한 부분
- 추가 매수 시 평균 매수가 계산
- WebSocket 자동 재연결
- 손익 및 손익률 계산



2) 내가 직접 작성한 코드


const marketValue = currentPrice * quantity
const cost = averagePrice * quantity
const pnl = marketValue - cost
const pnlPercent = cost > 0 ? (pnl / cost) * 100 : 0


포트폴리오에서 현재 손익과 손익률을 계산하는 부분이다. 현재 평가금액과 매입금액을 이용해 손익을 계산하고, 매입금액이 0일 때는 오류가 발생하지 않도록 처리하였다.
