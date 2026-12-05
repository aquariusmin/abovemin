# 기업분석 보고서 형식 (`phorage.research/v1`)

`/research`에 올라가는 보고서는 이 폴더의 파일입니다. 보고서 한 편은 폴더 하나입니다.

```
content/research/
  costco-2026/
    report.json
```

- 폴더 이름이 곧 주소입니다: `/research/costco-2026`. 소문자, 숫자, `-`만 씁니다.
- `_`로 시작하는 폴더는 읽지 않습니다(작업 중인 파일을 둘 곳).
- 형식 검사는 `src/lib/research/schema.ts`가 기준입니다. 이 문서와 다르면 스키마가 맞습니다.
- `npm test`와 `npm run build`가 모든 `report.json`을 검사합니다. 형식이 틀리면 빌드가 실패하고, 틀린 파일이 배포되지 않습니다.

## 원칙

- **글은 평문입니다.** HTML과 마크다운은 해석하지 않고 그대로 보입니다. 굵게, 링크 같은 꾸밈은 없습니다.
- **모든 수치에 출처를 답니다.** 문단, 표, 차트, 핵심 지표에 `source_ids`를 붙이고, `sources`에 그 id가 있어야 합니다. 없는 id를 쓰면 검사에서 실패합니다. 숫자(0–9)가 한 글자라도 든 `paragraph`·`list`·`table`에 `source_ids`가 없어도 실패합니다. 기간을 말할 뿐 수치 주장이 아니면 "최근 다섯 회계연도"처럼 글자로 씁니다. `heading`과 `callout`은 출처 필드가 없어 이 규칙의 대상이 아닙니다.
- **문장의 성격을 구분합니다.** 문단과 핵심 지표에 `kind`를 붙일 수 있습니다: `fact`(사실), `calc`(계산), `interpretation`(해석), `assumption`(가정). 화면에 작은 꼬리표로 보입니다.
- **내부 메모는 넣지 않습니다.** 주장 원장 id, 작업 메모, 승인 상태 같은 내부 정보는 공개본에서 빼고 내보냅니다.
- **초안은 공개되지 않습니다.** `status: "draft"`는 운영 사이트에 나오지 않습니다. 로컬에서 `RESEARCH_SHOW_DRAFTS=1 npm run dev`로 미리 봅니다.

## 최상위 필드

| 필드 | 필수 | 설명 |
|---|---|---|
| `schema` | ✓ | 항상 `"phorage.research/v1"` |
| `slug` | ✓ | 폴더 이름과 같아야 합니다 |
| `status` | ✓ | `"draft"` 또는 `"published"` |
| `title` | ✓ | 보고서 제목 (200자 이내) |
| `subtitle` | | 부제 |
| `summary` | ✓ | 두세 문장 요약. 목록, 검색 설명, 공유 카드에 쓰입니다 (400자 이내) |
| `company` | ✓ | `{ name, name_ko?, ticker?, market?, country? }` |
| `published_at` | ✓ | `YYYY-MM-DD` |
| `updated_at` | | `YYYY-MM-DD`. 내용을 고치면 바꿉니다 |
| `data_as_of` | ✓ | 데이터 기준 시점. 예: `"FY2025 (2025-08-31)"` |
| `video` | | `{ youtube_id, title }`. youtube_id는 11자 영상 id |
| `key_metrics` | | 핵심 지표 카드, 12개까지 (아래) |
| `sections` | ✓ | 본문 섹션 (아래) |
| `charts` | | `{ "<chart_id>": Chart }`. 본문에서 id로 부릅니다 |
| `sources` | ✓ | 출처 목록 (아래) |
| `assumptions` | | 가정 목록 (문자열 배열) |
| `limitations` | | 한계 목록 (문자열 배열) |
| `corrections` | | 정정 이력 `[{ date, text }]` |

## 핵심 지표

```json
{ "id": "revenue_fy2025", "label": "매출", "value": "$275.2B", "period": "FY2025", "kind": "fact", "source_ids": ["S1"] }
```

`value`는 화면에 보일 문자열 그대로입니다(단위 포함). `kind`를 빼면 `fact`입니다.

## 섹션과 블록

```json
{ "id": "business-model", "title": "사업 모델", "blocks": [ ... ] }
```

섹션 `id`는 목차의 앵커가 됩니다. 섹션이 세 개 이상이면 목차가 나옵니다. 블록 종류:

| `type` | 필드 |
|---|---|
| `paragraph` | `text`, `kind?`, `source_ids?` |
| `heading` | `text` (섹션 안의 소제목) |
| `list` | `items` (문자열 배열), `source_ids?` |
| `chart` | `chart_id` (`charts`의 키), `caption?` |
| `table` | `columns` (문자열 배열), `rows` (행마다 `columns`와 같은 수의 칸: 문자열·숫자·null), `caption?`, `source_ids?` |
| `callout` | `tone` (`"note"` 또는 `"caveat"`), `text` |

## 차트

```json
"revenue": {
  "type": "bar",
  "title": "매출 추이",
  "unit": "USD bn",
  "series": [
    { "name": "매출", "data": [ { "x": "FY2023", "y": 242.3 }, { "x": "FY2024", "y": 254.5 } ] }
  ],
  "source_ids": ["S1"],
  "note": "회계연도는 8월 말에 끝납니다."
}
```

- `type`: `"line"` 또는 `"bar"`. 시리즈는 5개까지, 점은 시리즈당 120개까지.
- `y`는 숫자 또는 `null`(값 없음). 단위 변환은 내보낼 때 끝내 둡니다. 화면은 받은 숫자를 그대로 그립니다.
- 차트마다 같은 값을 담은 표가 '표로 보기'로 함께 나옵니다.

## 출처

```json
{ "id": "S1", "title": "Costco Wholesale Corp. Form 10-K (FY2025)", "publisher": "SEC EDGAR", "url": "https://www.sec.gov/...", "accessed": "2026-12-01" }
```

`url`은 `https`만 받습니다. 본문의 `[S1]`을 누르면 이 항목으로 내려옵니다.
