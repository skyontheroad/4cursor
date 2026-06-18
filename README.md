# 오렌지카운티 은퇴 주택 전략 대시보드

SSA와 pension 월수입만으로 노후 생활비가 부족할 때, 거의 payoff가 끝난 집을
어떻게 활용할지 비교하는 한국어 정적 웹 대시보드입니다.

## 무엇을 비교하나요?

- 집 보유 + 아들 가족의 월 기여
- 집 보유 + 방/ADU 일부 임대
- 아들이 은행 loan으로 매입
- 아들에게 가족 간 할부매매
- 리버스 모기지로 생활비 보조
- Revocable Living Trust로 보유 및 승계 정리

각 시나리오는 월 현금흐름, 목표 생활비 대비 부족액, 가용 유동성, 양도세/비용
노출, 아들의 주택 승계 가능성, 전문가에게 확인할 질문을 보여줍니다.

## 실행 방법

의존성이 없는 정적 앱입니다.

```bash
python3 -m http.server 8080
```

브라우저에서 `http://localhost:8080`을 열면 됩니다. 단순히 `index.html` 파일을
브라우저로 열어도 동작하는 환경이 많지만, ES module 로딩을 위해 로컬 서버 실행을
권장합니다.

## 테스트

```bash
npm test
```

Node.js 내장 테스트 러너로 계산 모듈을 검증합니다. 별도 npm 패키지는 필요하지
않습니다.

## 유튜브 검색 결과 엑셀화

`노진준`으로 YouTube를 검색해 나온 공개 동영상 메타데이터를 데이터 파일로
정리했습니다.

생성된 파일:

- `data/noh_jinjoon_youtube_videos.xlsx` - 엑셀에서 바로 열기 좋은 파일
- `data/noh_jinjoon_youtube_videos.csv` - 구글 시트/엑셀/DB import용 CSV
- `data/noh_jinjoon_youtube_videos.json` - 프로그램에서 다시 활용하기 좋은 JSON

포함된 열:

- 순번, 검색어, 동영상 ID, 제목, 채널, 채널 URL, 업로더, 동영상 URL
- 길이, 조회수, 설명, 업로드일
- 제목에서 추정한 설교/행사일
- 수동으로 주제와 메모를 입력할 수 있는 열

다시 생성하려면:

```bash
python3 -m pip install --user --upgrade -r requirements.txt
python3 scripts/export_youtube_videos.py --query "노진준" --limit 50
```

검색어와 개수를 바꾸고 싶으면:

```bash
python3 scripts/export_youtube_videos.py --query "노진준 목사" --limit 100
```

참고: 현재 방식은 YouTube 공식 API 키 없이 공개 검색 결과의 메타데이터만 가볍게
정리합니다. 더 안정적으로 전체 목록, 업로드 날짜, 썸네일, 자막, 채널별 전체 영상까지
관리하려면 YouTube Data API 키를 연결하는 방식으로 확장하는 것이 좋습니다.

## 중요한 주의사항

이 도구는 교육용 계산기이며 법률, 세무, 투자, mortgage 조언이 아닙니다. 실제
계약, 소유권 이전, trust 설정, 세금 신고 전에는 다음 전문가와 확인하세요.

- CPA: basis, capital improvement, primary residence exclusion, CA 세금
- Estate planning attorney: revocable living trust, successor trustee, probate,
  life estate, lease-back
- Mortgage lender: 아들의 DTI, down payment, loan 승인 가능성
- Elder law/Medi-Cal 전문가: 장기요양, Medi-Cal 회수, 가족 돌봄 계약

특히 California Prop 19, step-up basis, 가족 간 매매의 적정 이자율과 문서화,
오렌지카운티 도시별 ADU/임대 규정은 개인 상황에 따라 결과가 크게 달라집니다.
