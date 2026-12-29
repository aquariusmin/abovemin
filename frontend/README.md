# frontend

phorage(abovemin.com)의 Next.js 앱입니다. 사이트 소개, 기술 스택, 개발·배포 흐름은 저장소 맨 위의 [`README.md`](../README.md)에 있습니다. 이 문서는 운영 절차를 다룹니다: 관리 화면, 마이그레이션 적용 순서, 사진 업로드, 백업과 복원.

## Portfolio (링크하지 않는 제출용 페이지)

`/portfolio`는 사이트 어디에서도 링크하지 않습니다. 주소를 아는 사람만 들어오는 채용 제출용 페이지이고, 아래 내용은 그 페이지의 기준입니다.

### Routes

- `/portfolio/submission`: 한국어 채용 제출용 포트폴리오
- `/portfolio/submission/[slug]`: 제출용 프로젝트 상세 페이지
- `/portfolio/print?mode=submission`: 기업 제출용 PDF 저장 화면
- `/en/portfolio/submission`: 영어 제출용 포트폴리오

### Content strategy

제출용 한국어 포트폴리오는 대표 프로젝트 3개를 먼저 보여줍니다.

1. **Busan Station Dwell Conversion Analysis**
   공개 승하차 데이터에서 원자료에 없는 체류 지표를 만들고, 초기 산식이 음수로 붕괴한 문제를 min-shift 보정으로 수정한 분석입니다.

2. **Telecom Customer Churn Analysis**
   공개 고객 이탈 데이터를 기반으로 고객군, 이탈 위험 신호, 설명 가능한 모델, 유지 전략을 연결한 분석입니다. 5.0%p 감소는 실행 전 목표이지 달성 성과로 표현하지 않습니다.

3. **Satellite GDP Insight**
   야간조도와 GDP의 관계를 대체 경제지표 관점에서 검증한 작업입니다. 기존 연구 주제를 새롭게 발명했다고 주장하지 않고, 직접 문제를 세우고 데이터 정합성을 확인한 과정에 초점을 둡니다.

북극항로, 퀀트 자동매매, 대한항공 재무분석, 수업 과제, 서비스 MVP, 설문 연구는 Explore / Archive 영역에 둡니다. 특히 북극항로는 AI 도움을 받아 낯선 도메인을 탐색한 작업이므로 대표 프로젝트로 앞세우지 않습니다.

### Claim boundaries

이 포트폴리오는 수치의 출처와 해석 범위를 함께 적는 방식을 기본 원칙으로 삼습니다.

- R²는 예측 정확도나 인과관계가 아니라 설명력으로만 표현합니다.
- 백테스트는 실거래 성과가 아니라 과거 데이터 기반 시뮬레이션으로 표현합니다.
- 고객 이탈 감소율은 실제 달성치가 아니라 실험 전 제안 목표로 표현합니다.
- AI 도움을 받은 작업은 대표 프로젝트가 아닌 탐색형 작업으로 낮춰 배치합니다.

## Admin (`/admin`)

`ADMIN_PASSWORD`로 로그인합니다(세션 8시간). 탭은 URL(`?tab=`)에 남으므로 새로고침해도 같은 탭이 열립니다. 모든 변경 API는 관리자 세션과 같은 출처(origin)를 확인하고, 본문은 `lib/admin/schemas.ts`의 zod 스키마로 검증합니다.

### 먼저: 마이그레이션 적용

`supabase/migrations/20260916000000_admin_studio.sql`을 Supabase SQL Editor(또는 `supabase db push`)로 적용합니다. 추가만 하는 마이그레이션이라 배포 전에 적용해도 기존 코드가 깨지지 않습니다.

- `albums.published / description`, `photos.hidden`, `products.sort_order`, 각 테이블의 `created_at / updated_at`(트리거로 갱신), `orders.tracking_carrier / tracking_number / admin_memo / updated_at`
- `photos.album_slug` FK를 `on update cascade`로 다시 겁니다 — 사진이 있는 앨범의 슬러그를 바꾸려면 필요합니다.

적용 전에 코드가 먼저 배포돼도 사이트는 동작합니다. 공개 조회는 컬럼이 없다는 오류(42703)를 받으면 필터 없이 다시 읽고, 관리 화면은 해당 기능 자리에 **"마이그레이션 적용 필요"**를 띄웁니다(숨김·공개 전환·송장·메모·상품 정렬).

그 다음 `supabase/migrations/20260916100000_archive_extras.sql`을 적용합니다. **순서가 중요합니다** — 이 파일은 앞 파일이 만드는 `public.set_updated_at()`을 트리거에 씁니다(앞 파일 없이 돌리면 트랜잭션 전체가 되돌려집니다). 역시 추가만 합니다.

- `photos`에 크기와 촬영 정보: `width / height / taken_at / camera / lens / focal_length / aperture / shutter / iso`, 그리고 채우기 작업이 이미 시도했는지 적는 `exif_checked_at`. 전부 nullable.
- `places(name, lat, lng, source)`: 장소 이름 하나에 대략의 좌표 하나. `numeric(4,1)`이라 DB가 소수점 한 자리(약 11km)로 자릅니다. 공개 읽기 허용.
- `notes`: 예전 `src/data/notes.ts` 배열의 자리. 공개 읽기는 `published = true`인 글만.

이 파일이 없어도 사이트는 지금처럼 보입니다: 지도 토글이 나타나지 않고, 라이트박스에 촬영 정보 줄이 없고, `/notes`는 첫 글 전처럼 404입니다(푸터·RSS·sitemap에도 없음). 테이블이 없다는 오류(42P01, PGRST205)도 "아직 없음"으로 읽습니다. 관리 화면의 촬영 정보·장소 좌표·노트 자리에는 "마이그레이션 적용 필요"가 뜹니다.

세 번째로 `supabase/migrations/20260917010000_upload_privacy.sql`을 적용합니다(archive-extras **다음**). `photos.gps_in_original boolean`(nullable) 하나를 더합니다 — 촬영 정보 채우기가 원본 메타데이터에 GPS·장소 태그가 남아 있으면 true, 없으면 false를 적고, null은 아직 모름입니다. 적용 전에는 채우기가 이 표시만 빼고 계속 동작하고, 개요에 "마이그레이션 적용 필요"가 뜹니다.

네 번째로 `supabase/migrations/20260917020000_shop_ready.sql`을 적용합니다(**archive_extras 다음**, upload_privacy와는 순서 무관). 역시 추가만 합니다.

- `products.status` — `draft`(초안) / `available`(판매 중) / `sold_out`(품절). **컬럼을 처음 만들 때만** 기존 행을 채웁니다: `in_stock and price > 0`이면 `available`, 아니면 `draft`. 지금의 ₩0 · 품절 자리표시자는 판 적이 없으므로 품절이 아니라 초안이 됩니다. 파일을 다시 돌려도 관리자가 바꾼 상태를 되돌리지 않습니다.
- `products.images` — `[{ url, label }]`(jsonb, 기본 `[]`). 첫 장이 커버. label은 앞면/뒷면/디테일/사용 예/기타 또는 40자 이하 자유 입력.
- `products.options` — `[{ id, label, price, in_stock }]`(jsonb, 기본 `[]`). id는 짧은 슬러그(영문 소문자·숫자·하이픈 1~32자)로, 장바구니 줄과 주문 기록에 남습니다.
- `products.edition` — "한정 30부" 같은 한 줄(nullable).
- `in_stock`·`image_url`·`price`는 **호환용으로 남고 서버가 맞춥니다**: `in_stock = (status = 'available')`, `image_url` = 첫 이미지, 옵션이 있으면 `price` = 가장 싼 옵션 가격.

이 파일 없이도 사이트는 동작합니다. 코드는 `status`가 없으면 backfill과 같은 규칙으로 상태를 계산하므로(`lib/product.ts`의 `productStatus`) 자리표시자는 적용 전에도 초안으로 숨고, 이미지는 `image_url` 한 장, 옵션은 없음으로 읽힙니다. 주문 API도 옛 컬럼만 읽어 주문을 받습니다. 관리 화면의 샵 탭에는 "마이그레이션 적용 필요"가 뜨고, 옵션·여러 장 이미지·에디션은 잠깁니다(그런 내용을 저장하려 하면 반쯤 저장하지 않고 409로 알립니다).

`supabase/migrations/20261014000000_order_email_status.sql`은 **순서와 무관하게** 적용합니다(앞 파일들에 의존하지 않습니다). 추가만 하고, 다시 돌려도 안전하고, backfill이 없습니다.

- `orders.buyer_email_sent_at`, `orders.owner_email_sent_at`(`timestamptz`, nullable) — 주문 접수 때 입금 안내 메일과 운영자 알림이 **실제로 나간 시각**. 두 통은 따로 보내고, 나간 쪽만 적습니다. 실패했거나 구매자 메일 전체 한도에 걸려 건너뛴 쪽은 null로 남고, 실패는 주문 번호와 함께 한 통씩 로그에 남습니다(`orders.email_send`). 관리 화면에서 주문 확인 메일을 다시 보내 성공하면 `buyer_email_sent_at`이 채워집니다.
- 이 파일 이전의 주문은 null이고, 그 null은 "안 나갔다"가 아니라 **"모른다"**입니다. 그래서 주문 탭의 **"메일 미발송"** 표시는 null만 보고 붙지 않습니다: 입금 안내 시각이 비어 있고, 그 주문에 운영자 알림 시각이 적혀 있거나 주문이 **기록 시작 시각**(두 컬럼을 통틀어 가장 이른 값) 이후에 들어온 경우에만 붙습니다(`lib/order-email-status.ts`). 옛 주문은 표시되지 않습니다. 반대로, 적용 직후부터 첫 기록이 생기기 전까지 두 통이 다 실패한 주문은 표시되지 않습니다 — 적용한 뒤 한동안은 로그도 같이 봅니다.
- `orders`에는 anon 정책이 없고 이 파일도 더하지 않습니다.

이 파일 없이도 주문은 받고 메일도 나갑니다. 시각을 적는 update가 컬럼이 없다는 오류(42703, PGRST204)를 받으면 경고만 남기고 넘어갑니다 — 응답을 보낸 뒤의 일이라 손님에게는 차이가 없습니다. 주문 탭에는 "마이그레이션 적용 필요"가 뜨고 "메일 미발송" 표시는 나오지 않습니다.

`supabase/migrations/20261014010000_product_addons.sql`은 **shop_ready 다음에** 적용합니다(order_email_status와는 순서 무관). 추가만 하고, 다시 돌려도 안전하고, backfill이 없습니다 — 기존 상품은 둘 다 빈 배열로 시작합니다.

- `products.addons` — `[{ id, label, price, in_stock }]`(jsonb, 기본 `[]`, 최대 10개). **추가 상품**: 그 상품에만 딸린 것(달력의 거치대 +₩3,000). 모양과 id 형식은 `options`와 같습니다. 따로 팔지 않고, 옵션과 무관하게 상품에 붙습니다.
- `products.related_ids` — `[12, 7, 3]`(jsonb, 기본 `[]`, 최대 6개). **함께 구매**: 상품 페이지에 같이 보여 줄 다른 상품의 id이고, 배열 순서가 화면 순서입니다. FK도 트리거도 없습니다 — 가리키던 상품이 지워지거나 초안이 되면 그 id는 읽을 때 무시됩니다.
- 공개 읽기 정책은 바꾸지 않습니다. 기존 정책이 행만 거르고 컬럼을 고르지 않으므로 두 컬럼도 anon 키로 읽힙니다(둘 다 상품 페이지에 그대로 보이는 정보입니다).

이 파일 없이도 사이트는 전과 같이 보입니다. 공개 화면은 컬럼이 없으면 추가 상품도 함께 구매도 없는 것으로 읽어 상품 페이지와 장바구니가 그대로이고, 주문 API는 `addons` 없이 상품을 다시 읽어 주문을 받습니다(추가 상품 줄이 든 주문만 400 — 적용 전에는 그런 줄을 담을 길이 없습니다). 관리 화면의 샵 탭에는 "마이그레이션 적용 필요"가 뜨고 **추가 상품**과 **함께 구매** 칸이 잠기며, 그런 내용을 저장하려 하면 반쯤 저장하지 않고 409로 알립니다. 나머지 수정(이름·가격·상태·이미지·옵션)은 그대로 됩니다.

되돌리기: `alter table public.products drop column if exists addons, drop column if exists related_ids;` — 먼저 코드를 이전 배포로 되돌린 뒤에 실행합니다(컬럼이 있는 동안 저장한 추가 상품과 함께 구매는 사라집니다).

`supabase/migrations/20261123000000_orders_email_optional.sql`은 **순서와 무관하게** 적용합니다. 추가가 아니라 제약을 푸는 변경이지만 행은 건드리지 않고, 다시 돌려도 안전합니다.

- `orders.email`의 NOT NULL을 풉니다. 체크아웃은 이메일을 받지 않고(연락처 필수), 이메일 없이 들어온 주문은 `email`이 null입니다. 그런 주문에는 손님 메일(입금 안내·배송 안내)이 나가지 않고, 주문 탭은 이메일 대신 연락처를 보이며 "메일 미발송" 표시를 끕니다. 운영자 알림은 그대로 나갑니다.

이 파일 없이도 주문은 받습니다. 주문 API가 null을 넣다가 NOT NULL 위반(23502)을 받으면 빈 문자열로 다시 넣고 경고(`orders.email_not_null`)를 남깁니다. 읽는 쪽은 null과 빈 문자열을 같게 봅니다.

되돌리기: 코드를 이전 배포로 되돌린 뒤 `update public.orders set email = '' where email is null; alter table public.orders alter column email set not null;`

`supabase/migrations/20261123010000_orders_delivery_method.sql`도 **순서와 무관하게** 적용합니다. 추가만 하고, 다시 돌려도 안전하고, backfill이 없습니다.

- `orders.delivery_method`(`text`, nullable, `parcel` 또는 `pickup`) — 체크아웃의 "받는 방법". 대면 전달 주문은 주소를 받지 않고 `address`는 빈 문자열입니다. 기존 주문은 null이고 택배로 읽습니다.
- 주문 탭은 대면 전달 주문에 칩을 붙이고, 펼치면 "수령"을 보여 주며 대면 전달이면 주소 줄을 뺍니다. CSV에 "수령 방법" 칸이, 운영자 알림 메일에 "수령" 줄이 있습니다.

이 파일 없이도 주문은 받습니다. insert가 컬럼이 없다는 오류를 받으면 컬럼 없이 다시 넣고, 대면 전달이면 메모 앞에 `[대면 전달]`을 붙입니다. 관리 화면·CSV·메일은 그 표시도 대면 전달로 읽습니다.

되돌리기: 코드를 이전 배포로 되돌린 뒤 `alter table public.orders drop constraint if exists orders_delivery_method_check; alter table public.orders drop column if exists delivery_method;`

`supabase/migrations/20261124000000_product_slug.sql`은 **shop_ready 다음에** 적용합니다(그 뒤 파일들과는 순서 무관). 추가만 하고, 다시 돌려도 안전합니다.

- `products.slug`(`text`, nullable, 유니크) — 상품 상세 주소 `/shop/<slug>`. 영문 소문자·숫자·하이픈, 글자가 하나 이상(숫자만이면 id와 헷갈립니다), 60자 이하(`products_slug_format` check, 관리 API의 `isValidSlug`와 같은 규칙). **컬럼을 처음 만들 때만** id 1(2027 탁상달력)에 `2027-calendar`를 넣습니다.
- 주소를 정한 상품을 숫자로 찾아오면(`/shop/1`) `/shop/<slug>`로 308 영구 이동합니다 — 이미 공유된 링크가 끊기지 않습니다. 주소를 비운 상품은 `/shop/<id>`. 장바구니·주문은 계속 숫자 id를 씁니다.
- 관리 화면 샵 탭의 상품 편집에 **주소** 칸이 있습니다. 다른 상품이 쓰는 주소는 409로 막습니다. 공유한 뒤에 주소를 바꾸면 예전 slug 주소는 끊깁니다(숫자 주소는 언제나 새 주소로 갑니다).

이 파일 없이도 사이트는 전과 같습니다: 모든 상품이 `/shop/<id>`이고, slug 주소는 404입니다. 관리 화면에는 "마이그레이션 적용 필요"가 뜨고 주소 칸이 잠기며, 주소를 저장하려 하면 409로 알립니다.

되돌리기(코드를 이전 배포로 되돌린 뒤): `drop index if exists public.products_slug_key; alter table public.products drop constraint if exists products_slug_format; alter table public.products drop column if exists slug;`

`supabase/migrations/20261123020000_admin_revoked_sessions.sql`은 순서와 무관합니다. 로그아웃한 관리자 세션을 모든 서버 인스턴스가 알게 하는 테이블입니다(RLS 켜짐, 정책 없음 — 서버만 씀). 적용 전에는 예전처럼 그 인스턴스 메모리에서만 로그아웃이 효력을 갖습니다. 되돌리기: `drop table if exists public.admin_revoked_sessions;`

**위치 정보는 공개 테이블에 저장하지 않습니다.** `photos`는 누구나 anon 키로 읽을 수 있어서, 사진별 위도·경도 컬럼은 두지 않습니다. 사진 GPS는 채우기 작업이 서버 메모리에서만 읽어 장소마다 중앙값을 소수점 한 자리로 반올림한 뒤 `places`에 넣고, 어떤 API 응답에도 반올림 전 좌표를 싣지 않습니다.

### 탭

- **개요** — 처리할 주문(입금 대기 + 준비 중)·사진·앨범·판매 중 상품 숫자, 단계별 주문 수, 최근 올린 사진 8장, 그리고 **고칠 곳**: 제목/장소가 비었거나 `-`인 사진(앨범별), 빈 앨범, 커버가 없거나 자기 사진이 아니거나 다른 앨범과 겹치는 앨범, 같은 곳의 다른 표기(`서울`/`Seoul` — 도구 탭의 장소 이름 바꾸기로 감), 판매 중인데 0원인 상품. 항목마다 고칠 자리로 바로 갑니다(사진 탭의 같은 이름 필터). 옛 사진의 보정거리는 건수만 보이고 도구 탭에 있습니다.
- **사진** — 사진 업로드(아래), 그리고 앨범별 사진 관리: 목록/격자 보기, `제목 없음`·`장소 없음`·`숨김` 필터, 행별 정보 수정·숨기기·삭제, 끌어 놓기 또는 ↑↓로 순서 변경 후 `순서 저장`. 체크박스(shift-클릭으로 범위)로 여러 장을 골라 **다른 앨범으로 이동**(대상 앨범 끝에 붙음), **장소/연도 일괄 입력**, **숨기기/보이기**, **삭제**를 한 번에 합니다(최대 200장).
- **앨범** — 만들기(제목에서 슬러그 제안, 수정 가능), 제목·슬러그·설명 수정, 공개/비공개 전환, 그 앨범의 사진 중에서 커버 고르기, 순서 변경, 사진이 0장인 앨범만 삭제. 비공개 앨범은 목록·검색에서 빠지고 주소로도 열리지 않습니다. 슬러그를 바꾸면 옛 주소는 404가 됩니다.
- **샵** — 상품 추가·수정·삭제(이름, 상태, 가격, 에디션, 카테고리, 태그, 설명, 정렬 순서), **이미지 여러 장**(업로드·설명 고르기·↑↓ 순서·빼기·커버로), **옵션**(추가·빼기·↑↓ 순서, 이름·가격·재고), **추가 상품**(옵션과 같은 줄 — 이 상품과 함께만 살 수 있는 것, 최대 10개), **함께 구매**(다른 상품을 눌러 고르고 ↑↓로 순서, 최대 6개 — 초안도 고를 수 있고 판매를 시작하면 보입니다). 이미지는 브라우저가 Cloudinary `phorage/shop`에 직접 올립니다. 새 상품은 **초안**으로 시작합니다. 판매 중으로 저장하려면 가격이 0원보다 커야 하고, 옵션이 있으면 재고 있고 가격이 있는 옵션이 하나는 있어야 합니다(서버가 zod와 함께 다시 확인). 저장하면 `/`, `/shop`, `/shop/[id]`, sitemap이 다시 구워집니다. 목록 카드에는 저장된 상태와 방문자가 보는 상태가 다를 때("옵션 모두 품절", "가격 확인") 그 차이가 칩으로 붙습니다.
- **주문** — 할 일 순서로 봅니다: 단계 필터(입금 대기·준비 중·배송 중·완료·취소)와 받는 방법 필터(택배·대면 전달), 검색(번호·이름·연락처·송장). 흐름은 받는 방법마다 다릅니다 — 택배는 입금 확인 → 배송 시작(택배사·송장을 같이 저장) → 배송 완료, 대면 전달은 입금 확인 → 전달 완료(`lib/admin/order-flow.ts`, 상태 값은 그대로라 마이그레이션 없음). 체크아웃이 이메일을 받지 않으므로 손님에게는 문자로 알립니다: 주문마다 지금 단계의 문구(입금 대기면 금액과 `BANK_INFO` 계좌, 발송 뒤면 송장)를 만들어 **복사**하거나 **문자 앱으로 열기**, 연락처는 **전화**·**복사**, 주소도 복사할 수 있습니다. 관리자 메모, 지금 필터에 걸린 주문의 **CSV 내려받기**(UTF-8 BOM, 한국어 Excel용). 이메일이 있는 옛 주문에는 배송 시작 때의 배송 안내 메일만 남습니다(안내 메일 재발송은 없앴습니다).
- **노트** — 짧은 글 목록(공개/초안 칩), 쓰기·고치기·지우기. 슬러그(영문 소문자·숫자·하이픈 1~80자, 영문 제목에서 제안), 날짜, 요약, 태그(쉼표로), 본문(빈 줄로 문단을 나눔 — 마크다운 없음), **해석 범위**(이 글이 주장하지 않는 것, 필수), 관련 포트폴리오 슬러그, 공개. 오른쪽 미리보기는 공개 글 페이지와 같은 규칙으로 문단을 나눕니다. 새 글은 초안으로 시작하고, 공개된 글이 한 편이라도 생기는 순간 `/notes`·푸터 링크·RSS·sitemap이 함께 나타납니다. 저장하면 `/notes`, `/notes/[slug]`, RSS, sitemap이 다시 구워지고, 공개된 글이 0편 ↔ 1편 이상으로 바뀔 때만 모든 페이지의 푸터(레이아웃)까지 다시 굽습니다. Supabase 대시보드에서 직접 공개 여부를 바꾸면 푸터는 다음 배포나 다음 노트 저장 때 따라옵니다.
- **설정** — 홈 히어로 타이틀·서브타이틀·이미지, 첫 사진 방식(고른 사진 / 지금 시각에 찍은 사진). 이미지는 주소를 붙여넣거나 **아카이브에서 고르기**(검색·앨범 필터)로 고릅니다.
- **도구** — 평소엔 쓰지 않는 정리·보정 도구를 모았습니다. **사진 점검**: 연도와 촬영일 불일치(`year` ≠ `taken_at`의 UTC 연도 — 사진별 또는 전부 "촬영일에 맞추기", 서버가 DB의 촬영일로 다시 계산), 저해상도 사진(긴 변 1200px 미만), 촬영 정보 없음(확인했는데 카메라·촬영일이 둘 다 없음), 위치 정보가 남은 원본(`gps_in_original = true` — 원본을 고친 뒤 "다시 확인"으로 갱신, 자동으로 지우지 않음). **장소 이름 바꾸기**는 한 표기를 모든 앨범에서 바꾸며, 바꾸기 전에 몇 장이 바뀌는지 먼저 보여 줍니다. **촬영 정보 채우기**: Cloudinary Admin API에서 원본의 크기와 EXIF(카메라·렌즈·초점거리·조리개·셔터·ISO·촬영일)를 읽어 사진마다 저장합니다. 버튼을 누르면 20장씩 순서대로 돌고 진행률을 보여 주며, 멈췄다가 이어서 할 수 있습니다. EXIF가 없는 사진도 "확인함"으로 표시돼 다시 묻지 않습니다. Admin API는 시간당 약 500회라 남은 호출이 20회 아래로 내려가면 멈춥니다(293장을 한 번 훑는 데 약 293회). 촬영일은 카메라 시계의 벽시계 시각을 시간대 없이 저장하고 날짜만 보여 줍니다. **장소 좌표**: 장소별 사진 수와 위도·경도(소수점 한 자리), 출처(GPS 자동 / 직접 입력 / 좌표 없음). 채우기 작업은 좌표가 **없는** 장소에만 그 장소 사진 GPS의 중앙값을 넣고, 이미 있는 값(손으로 고친 값 포함)은 덮어쓰지 않습니다. 지도 앱에서 `37.5665, 126.9780`을 위도 칸에 붙여 넣으면 두 칸이 같이 채워집니다. 저장하면 `/archive`가 다시 구워집니다. 그 아래 **쓰이지 않는 원본 정리**: `phorage/archive`, `phorage/shop`에서 사이트 어디에서도 참조하지 않는 파일을 찾아 골라 영구 삭제합니다(한 번에 100개). 삭제 직전에 서버가 참조(사진·앨범 커버·상품·사이트 설정)를 다시 확인하고, 그 사이 쓰이게 된 파일은 건너뜁니다.

### 공개 화면에 나가는 것

- **샵의 세 상태** — 초안은 어디에도 없습니다(/shop 목록, 홈, sitemap에서 빠지고 `/shop/[id]`는 404). 판매 중은 담을 수 있습니다. 품절은 /shop에 **품절** 배지를 달고 남고(지난 에디션도 작업의 일부로 보이게), 상세 페이지도 열리지만 담기 버튼이 잠깁니다. sitemap에는 판매 중(0.8)과 품절(0.4)이 올라갑니다. 홈의 소품 띠는 판매 중만 보여 줍니다. 판매 중인데 옵션이 전부 품절이면 품절로 보입니다.
- **상품 상세** — 큰 사진 + 썸네일 줄. 프레임은 사진마다 그 비율을 따르고(서버가 Cloudinary에서 비율을 읽음) 자르지 않습니다. 썸네일은 Tab으로 닿고 ←/→/Home/End로 옮기며, 휴대폰에서는 큰 사진을 좌우로 밀어 넘깁니다. 설명(앞면·뒷면…)이 사진 아래 캡션으로 붙습니다. `images`가 비어 있으면 `image_url` 한 장입니다.
- **옵션** — 옵션이 있는 상품은 알약 모양 라디오(방향키로 이동, 품절 옵션은 비활성) 중 **하나를 반드시 골라야** 담깁니다. 가격 줄은 고르기 전 "₩ 38,000부터", 고른 뒤 그 옵션의 가격입니다. 목록 카드의 + 버튼은 옵션 상품에는 없습니다(고르는 자리는 상세).
- **장바구니·주문** — 줄의 열쇠는 상품 id + 옵션 id라 같은 포스터의 A3와 A2는 다른 줄입니다. 옵션 이전에 저장된 장바구니는 자동으로 옮겨집니다. 체크아웃은 id·옵션 id·수량만 보내고, **주문 API가 DB에서 옵션을 다시 찾아 그 옵션의 가격으로 합계를 냅니다**(없는 옵션·품절 옵션·옵션을 안 고른 줄·초안 상품은 400). `orders.items`에는 `{id, name, option_id, option_label, price, quantity}`가 남고, 주문 메일·관리 화면 주문 탭·CSV가 옵션 이름을 같이 적습니다. 옵션 이전의 주문은 이름만 보입니다.
- **추가 상품** — 상품 페이지의 옵션 아래에 이름·가격과 0에서 시작하는 수량 버튼으로 나오고, "담기"가 상품과 고른 추가 상품을 한 번에 담습니다. 품절인 추가 상품은 보이되 고를 수 없습니다. 장바구니에서는 제 수량을 가진 줄(열쇠는 상품 id + 추가 상품 id)로 부모 상품 줄 바로 아래에 "추가" 칩과 함께 놓이고, 따로 수량을 바꾸거나 지울 수 있습니다. 그 상품의 마지막 줄을 지우면 추가 상품 줄도 같이 사라집니다(무엇이 같이 빠졌는지 한 줄로 알립니다). 체크아웃은 추가 상품 줄을 `{ id: 부모 상품, addon_id, quantity }`로만 보내고, **주문 API가 `products.addons`에서 이름과 가격을 다시 읽습니다.** 같은 주문에 부모 상품의 줄이 없거나, 부모가 초안·품절이거나, 추가 상품이 없어졌거나 품절이면 400입니다. `orders.items`의 추가 상품 줄에는 `addon_id`·`addon_label`이 더 붙고(이름은 부모 상품), 주문 메일·주문 탭·CSV에 "2027 Calendar · 추가: 거치대"로 적힙니다. 다른 줄과 옛 주문에는 그 키가 없습니다.
- **함께 구매** — 상품 페이지 아래에 관리자가 고른 다른 상품이 사진·이름·가격과 함께 나옵니다. 옵션이 없으면 그 자리에서 담는 + 버튼, 옵션이 있으면 그 상품 페이지로 가서 고릅니다. 품절은 "품절"로 남고, 초안과 지워진 상품은 빠집니다. 담기면 평범한 장바구니 줄입니다. 고른 상품의 가격·상태·사진을 고치면 이 구역도 같이 다시 구워집니다(상품 저장이 모든 `/shop/[id]`를 무효화합니다).

- **/archive "지도로 보기"** — 앨범을 가로지르는 필터 패널의 토글. 좌표가 있는 장소마다 점 하나(넓이 ∝ 사진 수), 전체 / 한국 / 일본 / 북미 / 호주 / 유럽 칩으로 다시 맞춥니다. 겹친 점은 묶여서, 누르면 확대하거나 목록을 엽니다. 점을 누르면 장소 필터가 그 장소로 바뀝니다. 좌표가 하나도 없으면 토글 자체가 없습니다. 지도는 열 때만 내려받습니다(d3-geo + `world-atlas/land-110m.json`, 약 81 KB / gzip 32 KB) — 외부 요청 없음.
- **라이트박스** — 촬영 정보가 있으면 한 줄("2019.07.31 · iPhone 7 · 4mm · f/1.8 · 1/1053s · ISO 20")과, **이 사진으로 프린트 문의** 링크(`mailto:`, 제목과 본문에 사진 캡션과 사진 페이지 링크). "링크 복사"도 사진 페이지 주소를 복사합니다. 예전에 건넨 `?p=` 링크는 계속 앨범에서 라이트박스를 엽니다.
- **사진 페이지 `/archive/[slug]/[id]`** — 사진 한 장, 촬영일·장소·카메라·설정·컬렉션, 링크 복사와 프린트 문의, 앨범 안의 이전/다음(←/→). 링크 미리보기는 사진을 자르지 않고 1200×630 종이색 여백에 얹은 Cloudinary 이미지입니다. 숨긴 사진, 비공개 앨범, 다른 앨범의 주소는 404이고, sitemap에 실립니다. 카메라를 누르면 `/archive?camera=…`로 그 카메라 사진만 걸러 봅니다.
- **타임라인 `/archive/timeline`** — 촬영일 기준 연도 → 달, 촬영일이 없으면 그해의 "날짜 미상". `/archive`의 "전체에서 찾기" 옆 버튼으로 갑니다.
- **홈 "몇 년 전 오늘"** — 서울 날짜로 오늘과 월·일이 같은 사진(없으면 앞뒤 사흘, 최대 6장). 맞는 사진이 없으면 섹션이 없습니다. 홈의 ISR 60초 주기에 날짜가 따라갑니다.
- **앨범 설명** — 관리 화면의 앨범 "설명"이 앨범 페이지 제목 아래와 검색 설명에 나옵니다. 비어 있으면 줄이 없습니다.
- **그리드** — 크기가 저장된 사진은 이미지가 오기 전에 비율만큼 자리를 잡고, 그 칸에 흐린 32px 미리보기를 깝니다(크기 자체가 아니라 비율만 씁니다).

## Lab · 시장 대시보드 (`/lab/markets`, 본인 전용)

PC의 [market-intelligence-dashboard](https://github.com/aquariusmin/market-intelligence-dashboard)가 계산한 결과를 보여 주는 본인 전용 페이지입니다(개요 · 뉴스·공시 · 모델 검증 · 운영 상태).

- **보이는 사람:** 관리자 세션(`/admin` 로그인)이 있을 때만. 없으면 그냥 404이고, `noindex`이며, Nav·sitemap에 없습니다. 페이지마다 `requireOwner()`(`lib/markets/store.ts`)를 부릅니다.
- **데이터 흐름:** PC cron → `mi_cli.py publish` → `POST /api/lab/markets/ingest`(Bearer 토큰) → 비공개 Storage 버킷 `mi-dashboard`의 `v1/{core,news,performance}.json`을 덮어씀 → 페이지가 service-role로 읽음. PC에는 service-role 키가 없고, 업로드 토큰은 이 세 파일을 바꾸는 일만 할 수 있습니다.
- **재배포 금지 데이터:** KRX·토스증권 시세 파생값이라 공개 테이블이나 공개 버킷에 두지 않습니다. S&P 500·NASDAQ 100은 FRED 저장 금지 때문에 SPY·QQQ(토스) 기준으로 올라옵니다.
- **켜기 (한 번만):**
  1. `supabase/migrations/20261016120000_mi_dashboard_bucket.sql`을 SQL Editor에서 실행(비공개 버킷 생성, 순서 무관).
  2. Vercel 환경변수 `MI_PUBLISH_TOKEN`(32자 이상 무작위 문자열)을 Production에 추가하고 재배포.
  3. PC의 `~/.config/mi/env`에 같은 `MI_PUBLISH_TOKEN`과 `MI_PUBLISH_URL=https://www.abovemin.com/api/lab/markets/ingest`(apex는 307 리다이렉트라 `www`).
- **로컬에서 보기:** `mi_cli.py publish --out <폴더>`로 묶음을 만들고 `MI_LOCAL_BUNDLE_DIR=<폴더> npm run dev`. 이 변수는 production에서 무시됩니다. 관리자 로그인은 평소처럼 필요합니다.

## Lab · VETO (`/lab/veto`, 비공개)

PC가 데이터까지 넣어 만든 HTML 한 장을 그대로 보여 주는 페이지입니다. 화면 코드와 데이터는 이 저장소에 없고, 화면을 고쳐도 재배포하지 않습니다.

- **보이는 사람:** 공유 링크(`/lab/veto?key=<VETO_SHARE_KEY>`)를 받은 팀원과 관리자 세션. 둘 다 아니면 404이고, `noindex` 헤더를 보내며, Nav·sitemap·robots.txt에 없습니다.
- **데이터 흐름:** PC → `POST /api/lab/veto/ingest`(Bearer `VETO_PUBLISH_TOKEN`) → 비공개 버킷 `mi-dashboard`의 `veto/v1/dashboard.json` → 페이지가 압축을 풀어 스트림으로 전송. 형식과 상한은 `lib/veto/payload.ts`.
- **격리:** 올라온 문서는 `/lab/veto/view`가 `sandbox allow-scripts`로 보내고 `/lab/veto`의 iframe 안에서 돕니다. `allow-same-origin`을 더하지 않습니다 — 올라온 스크립트가 관리자 세션에 닿게 됩니다.
- **새로고침:** 문서 안에서 `location.reload()`를 부르면 관리자 쿠키(SameSite=Strict)가 빠져 404가 됩니다. `parent.postMessage('veto:reload', '*')`로 틀에 부탁합니다(5초에 한 번까지).
- **켜기 (한 번만):** Vercel Production에 `VETO_PUBLISH_TOKEN`(32자 이상)을 추가하고 재배포. 버킷은 위 시장 대시보드와 같은 것을 씁니다.
- **공유 링크:** Vercel Production의 `VETO_SHARE_KEY`(32자 이상, 없거나 짧으면 링크 비활성). 링크를 끊으려면 값을 바꾸고 재배포합니다.

## Archive photo upload

아카이브 사진은 두 가지 방법으로 추가합니다. Cloudinary 콘솔과 Supabase Studio를 오갈 필요는 없습니다.

**1. `/admin` → 사진 탭** — 앨범을 고르고 사진을 끌어다 놓으면 브라우저가 Cloudinary로 직접 올립니다(서버를 거치지 않으므로 원본 크기 제한이 없습니다). EXIF 촬영일에서 연도가 자동으로 채워지고, 제목/장소를 확인한 뒤 저장하면 `photos` 행이 만들어집니다. 저장 응답을 보낸 **뒤에** 서버가 방금 넣은 사진의 촬영 정보를 채웁니다(`after`, 15초 상한) — 저장 자체는 이 작업의 성공 여부와 상관없고, 시간 안에 못 끝낸 사진은 도구 탭의 "촬영 정보 채우기"가 가져갑니다. 장소와 연도는 일괄 적용 칸으로 한 번에 넣을 수 있습니다. 이미 올라간 사진의 수정·순서·숨김·일괄 작업은 위의 **사진** 탭 설명을 봅니다.

**올리기 전에 위치 정보를 지웁니다.** Cloudinary 원본은 딜리버리 URL에서 변환 구간만 빼면 누구나 받을 수 있어서, 두 경로 모두 파일을 올리기 전에 `src/lib/exif-strip.ts`로 위치 정보를 지웁니다. JPEG은 무손실입니다 — 압축된 영상(SOS~EOI)은 바이트 그대로 두고, EXIF의 GPS IFD를 0으로 덮고 `GPSInfo` 포인터를 빼며, XMP(iPhone은 여기에도 위치를 적습니다)와 APP13(IPTC)은 세그먼트째 뺍니다. 카메라·렌즈·노출·촬영일은 남으므로 촬영 정보 채우기는 그대로 동작합니다. HEIC·PNG·WebP·TIFF는 위치가 없으면 그대로, 있으면 브라우저가 열 수 있을 때 JPEG(품질 0.95)로 다시 구워 올리고("위치 정보를 지우려고 JPEG로 변환했습니다"), 열 수 없으면(Chrome의 HEIC) 올리지 않고 JPEG로 내보내 달라고 안내합니다. CLI는 다시 인코딩하지 않고 그런 파일을 건너뜁니다. 행마다 "위치 정보 제거됨 / 없음" 배지가 붙습니다. 지우기 전에 읽은 GPS는 브라우저에서 곧바로 소수점 한 자리로 반올림해 저장 요청에 싣고(서버가 다시 자름), 좌표가 **없는** 장소에만 중앙값을 `places`에 넣습니다. 샵 상품 이미지도 같은 관문(`uploadToCloudinary`)을 지납니다. CLI는 TS 파일을 그대로 import하므로 Node 22.18 이상이 필요합니다.

삭제는 사이트에서 내리는 것까지이고 Cloudinary 원본은 남습니다 — 원본 정리는 도구 탭에서 따로 합니다. 사진 파일 자체를 교체하는 것은 지원하지 않습니다 — 새로 올리는 쪽을 씁니다.

**2. CLI** — 수십~수백 장을 한 번에 밀어 넣을 때 씁니다.

```bash
npm run photos:add -- --album=korea --location=Seoul --dry-run ./photos/*.jpg
npm run photos:add -- --album=korea --location=Seoul ./photos/*.jpg
```

두 경로 모두 `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_CLOUD_NAME`이 필요합니다(`.env.example` 참고). 프로덕션에서 업로드하려면 Vercel 환경변수에도 같은 값을 넣어야 합니다.

저장하지 않고 화면을 떠나면 파일은 Cloudinary에 남되 사이트에는 노출되지 않습니다. 도구 탭의 "쓰이지 않는 원본 정리"에서 찾아 지울 수 있습니다.

## 백업

매일 03:17(KST)에 `.github/workflows/backup.yml`이 Supabase 데이터를 내보내 **age로 암호화**한 뒤 GitHub Actions 아티팩트로 남깁니다. Actions 탭 → **DB backup** → **Run workflow**로 언제든 수동 실행할 수 있습니다.

### 무엇을, 어디에

- **테이블**: `albums`, `photos`, `products`, `orders`, `site_settings`, `places`, `notes`, `quant_fleet`. PostgREST(service-role 키)로 기본키 순서대로 1000행씩 끝까지 읽고, 받은 행 수가 서버가 알려 준 총계와 다르거나 기본키가 겹치면 다시 받습니다. 앞의 다섯 테이블은 읽기에 실패하면 백업 전체가 실패하고, 뒤의 셋은 테이블이 없으면(404) 경고만 남기고 건너뜁니다. `albums`나 `photos`가 0행이면 "빈 백업이 성공처럼 보이는" 사고로 보고 실패시킵니다.
- **아티팩트** `abovemin-backup-YYYYMMDD` (보관 **30일**):
  - `abovemin-backup-YYYYMMDD.tar.age` — 암호문. 안에 `<table>.json`, `manifest.json`, `migrations/*.sql`, `schema/openapi.json`(컬럼·타입·기본키·FK), `schema/tables.sql`(기본 테이블 DDL 초안)이 있습니다.
  - `manifest.json` — **평문**. 테이블 이름, 행 수, 시각, 마이그레이션 파일 이름만 담습니다. 같은 내용이 실행 요약(Summary)에도 찍힙니다.
- **저장소가 공개**라서 로그와 아티팩트는 누구나 볼 수 있다고 가정합니다. `orders`에는 고객 이름·이메일·전화·주소가 있으므로 평문 JSON은 러너 임시 디렉터리에만 있다가 지워지고, 스크립트는 응답 본문을 찍지 않습니다(테이블 이름·행 수·HTTP 상태·오류 코드만).
- DB 비밀번호가 없어 `pg_dump`는 쓰지 않습니다. 그래서 인덱스·트리거·check/unique 제약 같은 스키마 세부는 백업에 **없습니다** — `migrations/`와 `schema/tables.sql`이 그 자리를 대신합니다(아래 복원 참고).

### 켜기 (한 번만)

1. **age 키를 로컬에서 만듭니다.** age 1.3 이상이 필요합니다(`brew install age`).

   ```bash
   mkdir -p ~/.config/abovemin && chmod 700 ~/.config/abovemin
   age-keygen -pq -o ~/.config/abovemin/backup-age.key
   age-keygen -y ~/.config/abovemin/backup-age.key   # 공개 키(age1pq1…) 한 줄 출력
   ```

   `-pq`(포스트퀀텀 하이브리드)를 권합니다. 공개 저장소의 아티팩트는 누구나 내려받을 수 있으므로, "지금 받아 두고 나중에 푸는" 경우까지 막는 편이 낫습니다. `-pq` 없이 만든 일반 키(`age1…`)도 동작하지만 **두 종류를 한 파일에 섞을 수는 없습니다**.

2. **개인 키는 오프라인에만 둡니다.** `backup-age.key` 파일 내용을 비밀번호 관리자(1Password 등)에 보안 노트로 저장합니다. 이 키를 잃으면 모든 백업을 풀 수 없고, 반대로 이 키는 GitHub 시크릿·저장소·Vercel 어디에도 넣지 않습니다.

3. **공개 키를 커밋합니다.** `scripts/backup/recipients.txt`의 `REPLACE_ME_WITH_AGE_PUBLIC_KEY` 줄을 위에서 출력된 공개 키로 바꿉니다(공개 키라 커밋해도 안전합니다). 이 줄이 바뀌기 전까지 워크플로는 일부러 실패합니다.

4. **GitHub 시크릿**(Settings → Secrets and variables → Actions → Repository secrets):
   - `SUPABASE_URL` — `https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase 대시보드 → Project Settings → API의 service-role(또는 `sb_secret_…`) 키

5. Actions 탭에서 **DB backup**을 한 번 수동 실행해 아티팩트와 요약의 행 수를 확인합니다.

키를 바꿀 때는 새 공개 키로 `recipients.txt`를 교체하되, 옛 개인 키도 30일(마지막 옛 백업이 만료될 때)까지는 보관합니다.

### 복원

```bash
# 1. 아티팩트를 내려받아 풀고(zip), 저장소 **밖**에서 복호화한다
#    (저장소 안에 풀면 고객 정보가 든 JSON을 실수로 커밋할 수 있다)
mkdir -p ~/abovemin-restore && chmod 700 ~/abovemin-restore
age -d -i ~/.config/abovemin/backup-age.key abovemin-backup-20260917.tar.age | tar -C ~/abovemin-restore -xf -
cat ~/abovemin-restore/abovemin-backup-20260917/manifest.json
```

복원이 끝나면 `rm -rf ~/abovemin-restore`로 평문을 지웁니다.

2. **새 Supabase 프로젝트에 스키마를 세웁니다.** SQL Editor에서 순서대로 실행합니다.
   1. `schema/tables.sql` — 대시보드에서 만든 기본 테이블(albums·photos·products·orders·site_settings·quant_fleet)과 그 RLS 정책의 **초안**입니다. OpenAPI에서 되살린 것이라 인덱스·check/unique 제약은 없으니 읽어 보고 실행합니다.
   2. `migrations/*.sql` — 파일 이름 순서대로. `places`·`notes`와 트리거, albums/photos 공개 정책, `photos_album_slug_sort_order_idx` 인덱스가 여기서 생깁니다.

3. **데이터를 넣습니다.** 먼저 계획만 봅니다(기본이 `--dry-run`이고, 네트워크 요청을 하지 않습니다).

   ```bash
   node scripts/backup/restore.mjs --dir ~/abovemin-restore/abovemin-backup-20260917 --url https://<new-ref>.supabase.co
   ```

   확인했으면 실제로 넣습니다. 대상은 **항상 명시**합니다 — URL은 `--url`로만, 키는 `RESTORE_SERVICE_ROLE_KEY`로만 받고 `.env.local`의 값은 읽지 않습니다(새 프로젝트에 넣으려다 프로덕션을 덮어쓰는 사고를 막기 위해서).

   ```bash
   RESTORE_SERVICE_ROLE_KEY='<new project service-role key>' \
     node scripts/backup/restore.mjs --dir ~/abovemin-restore/abovemin-backup-20260917 --url https://<new-ref>.supabase.co --apply
   ```

   - 순서는 FK 의존 순서입니다: `albums` → `photos` → `products` → `orders` → `site_settings` → `places` → `notes` → `quant_fleet`. 500행씩 upsert(`resolution=merge-duplicates`)하므로 중간에 실패해도 다시 돌리면 됩니다. `--only photos,albums`로 일부만 넣을 수 있습니다.
   - ⚠️ **`notes.id`는 `generated always as identity`**라 PostgREST로 id를 넣으면 거절됩니다(428C9). 스크립트는 id를 빼고 `slug`로 upsert합니다 — 노트 번호는 새로 매겨지지만 id를 참조하는 곳은 없습니다. 원래 id를 꼭 지켜야 하면 SQL Editor에서 `insert into public.notes (...) overriding system value select ...`로 넣습니다.
   - `numeric` 값(`places` 좌표, `quant_fleet`)은 자릿수가 깎이지 않게 원문 그대로 보냅니다.

4. **시퀀스를 맞춥니다.** albums·photos·products·orders의 id는 명시해 넣었으므로 시퀀스가 1에 머물러 있습니다. 스크립트가 마지막에 출력하는 `select setval(...)` 네 줄을 SQL Editor에서 실행하지 않으면 다음 사진 업로드·주문이 기본키 충돌로 실패합니다.

5. Vercel 환경변수의 `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY`/`SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`와 GitHub 시크릿을 새 프로젝트 값으로 바꾸고 재배포합니다. 사진 파일 자체는 Cloudinary에 있으므로 DB 행만 돌아오면 그대로 보입니다.

스크립트의 순수 로직 테스트: `node --test scripts/backup/lib.test.mjs` (저장소 루트에서, 의존성 없음). 이 파일이나 워크플로를 고치는 PR에서 자동으로 돕니다.

## Development

명령과 환경 변수는 [`../README.md`](../README.md#개발)를 봅니다. 이 프로젝트는 Next.js 16을 씁니다. 라우팅, 메타데이터, 정적 경로 관련 코드를 수정할 때는 `node_modules/next/dist/docs/`의 현재 문서를 먼저 확인합니다.

## Portfolio submission checklist

- 대표 프로젝트가 부산 체류 분석, 고객 이탈 XAI, Satellite GDP Insight 순서로 보이는지 확인
- 북극항로가 Explore / Archive 영역에 있는지 확인
- `/portfolio/print?mode=submission`에서 PDF 저장 시 대표 3개가 먼저 나오는지 확인
- 성과처럼 읽힐 수 있는 숫자 옆에 해석 범위가 붙어 있는지 확인
