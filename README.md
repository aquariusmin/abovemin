# phorage · abovemin.com

사진 찍는 이상민의 개인 사이트 **phorage** 저장소입니다. 여행 다니면서, 또 그냥 일상에서 찍은 사진을 앨범으로 올려요. 그 사진으로 인화물·엽서·달력도 만들어서 팝니다.

**https://www.abovemin.com**

## 사이트 구성

| 경로 | 내용 |
|---|---|
| `/` | 홈. 대표 사진, 최근 올라온 사진, 새로 나온 소품 |
| `/archive` | 사진 아카이브. 앨범별 보기, 타임라인, 지도, 라이트박스와 촬영 정보 |
| `/shop`, `/cart` | 소품 판매. 계좌이체로 주문을 받고 메일로 안내합니다(PG 없음) |
| `/notes` | 짧은 글과 RSS |
| `/lab` | 개발 기록과 시장 대시보드 |
| `/admin` | 사진·앨범·상품·주문을 관리하는 화면 |

## 기술 스택

- **Next.js 16** (App Router), **React 19** + React Compiler, TypeScript
- **Tailwind CSS 4**, shadcn 방식의 디자인 토큰
- **Supabase**(Postgres, RLS): 사진·앨범·상품·주문 데이터
- **Cloudinary**: 사진 원본과 변환. `next/image`는 커스텀 로더로 Cloudinary에 폭과 품질을 직접 넘깁니다
- **Resend**: 주문 확인 메일
- **Vercel**: 호스팅. `main`에 머지하면 바로 배포됩니다
- **Vitest**: 단위 테스트, **GitHub Actions**: CI와 야간 백업

## 저장소 구조

```
frontend/              Next.js 앱 (명령은 모두 여기서 실행)
  src/app/             라우트
  src/components/      UI 컴포넌트
  src/lib/             데이터 접근, Cloudinary, 주문 메일, 팔레트 등
supabase/migrations/   DB 스키마 변경 (적용 순서가 중요합니다)
scripts/backup/        DB 야간 암호화 백업과 복원
.github/workflows/     CI(ci.yml), 백업(backup.yml)
DESIGN.md              디자인 시스템: 색, 타이포, 컴포넌트, 반응형 규칙
```

## 디자인

디자인 시스템 이름은 **Lavender Mist**입니다. 회색기가 도는 채도 낮은 여름 뮤트 팔레트를 썼어요. 바탕은 거의 무채색으로 두었습니다. 색은 사진에서 나오게 하고 싶었거든요.

| 역할 | 색 |
|---|---|
| 주 색 (버튼·링크) | `#4a5a78` |
| 강조 (밑줄·표식) | `#b4afd4` |
| 섹션 띠 | `#ecebf2` |
| 바탕 | `#f8f8fa` |
| 오류 | `#a9505f` |
| 푸터 | `#1f2433` |

사진은 자르지 않아요. 프레임이 사진 비율에 맞춰집니다. 자세한 규칙은 [`DESIGN.md`](DESIGN.md)에 있습니다.

## 개발

Node 24를 씁니다.

```bash
cd frontend
npm ci
npm run dev         # 로컬 서버
npm run typecheck
npm run lint
npm test
npm run build
```

`.env.local`이 있어야 돌아갑니다(Supabase, Cloudinary, Resend, 관리자 비밀번호). 이 값들은 저장소에 올리지 않았어요. 그리고 로컬 서버도 운영 DB를 그대로 읽고 씁니다. 그래서 로컬에서 주문을 넣으면 진짜 주문이 생기고 메일도 나가요.

## 배포

1. 브랜치를 만들어 작업합니다. `main`에 직접 푸시하지 않습니다.
2. PR을 엽니다. CI가 typecheck, lint, test, build를 돌리고 Vercel이 미리보기를 만듭니다.
3. 머지 커밋으로 머지하면 abovemin.com에 배포됩니다.

새 컬럼을 읽는 코드는 마이그레이션보다 먼저 배포돼도 안 깨지게 짭니다(`src/lib/db-compat.ts`).

## 더 읽을 것

- [`frontend/README.md`](frontend/README.md): 관리 화면, 마이그레이션 적용 순서, 사진 업로드, 백업과 복원
- [`DESIGN.md`](DESIGN.md): 디자인 시스템
