import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/site';
import { shareCard } from '@/lib/share-card';

/*
 * 개인정보 처리방침. 코드가 실제로 하는 일과 맞아야 한다 — 수집 항목·위탁 업체·보관 기간을
 * 바꾸는 변경(체크아웃 필드, 새 외부 서비스, 백업 보관 기간)을 하면 이 페이지도 고치고
 * EFFECTIVE_DATE와 아래 '변경 이력'을 갱신한다.
 *
 * 근거 코드: src/app/api/orders/route.ts(주문 항목, 운영자 메일), src/lib/rate-limit.ts(IP),
 * src/app/api/client-error/route.ts(오류 기록), src/components/SiteAnalytics.tsx(GA),
 * .github/workflows의 백업(30일 보관).
 */

const EFFECTIVE_DATE = '2026년 12월 6일';

export const metadata: Metadata = {
  title: '개인정보 처리방침',
  description: 'phorage(abovemin.com)가 어떤 개인정보를 왜 받고, 얼마나 보관하며, 누구에게 맡기는지 설명합니다.',
  alternates: { canonical: '/privacy' },
  ...shareCard({
    title: '개인정보 처리방침 | phorage',
    description: 'phorage(abovemin.com)가 어떤 개인정보를 왜 받고, 얼마나 보관하며, 누구에게 맡기는지 설명합니다.',
    path: '/privacy',
  }),
};

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-display-ko mt-14 scroll-mt-28 text-xl font-medium tracking-tight text-ink md:text-2xl">
      {children}
    </h2>
  );
}

const processors = [
  { name: 'Supabase Inc.', task: '주문 정보 저장(데이터베이스), 요청 횟수 제한 기록', items: '주문 정보, IP 주소' },
  { name: 'Vercel Inc.', task: '사이트 호스팅, 방문 통계(쿠키 없음)', items: '접속 기록, IP 주소' },
  { name: 'Resend', task: '새 주문을 운영자에게 알리는 메일 발송', items: '주문 정보' },
  { name: 'Google LLC', task: '방문 분석(Google Analytics)', items: '쿠키 식별자, 방문 페이지, 기기·브라우저 정보' },
  { name: 'GitHub Inc.', task: '데이터베이스 백업 보관(암호화)', items: '주문 정보' },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-canvas text-ink-body">
      <article className="mx-auto max-w-[760px] break-keep px-5 pb-24 pt-14 text-[15px] leading-[1.85] sm:px-6 md:px-10 md:pt-24">
        <p className="eyebrow text-muted-foreground">Privacy</p>
        <h1 className="font-display-ko mt-3 text-3xl font-medium tracking-tight text-ink md:text-4xl">개인정보 처리방침</h1>
        <p className="mt-5">
          phorage(abovemin.com, 이하 &lsquo;사이트&rsquo;)는 주문을 처리하고 사이트를 운영하는 데 필요한 만큼만 개인정보를 받습니다.
          이 방침은 무엇을 왜 받고, 얼마나 보관하며, 누구에게 맡기는지 설명합니다.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">시행일: {EFFECTIVE_DATE}</p>

        <H2 id="items">1. 받는 정보와 쓰는 곳</H2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-4 font-medium">언제</th>
                <th className="py-2 pr-4 font-medium">받는 정보</th>
                <th className="py-2 font-medium">쓰는 곳</th>
              </tr>
            </thead>
            <tbody className="align-top">
              <tr className="border-b border-border">
                <td className="py-3 pr-4">샵에서 주문할 때</td>
                <td className="py-3 pr-4">
                  이름, 휴대전화 번호, 배송지 우편번호·주소, 요청사항(적은 경우)
                  <br />
                  <span className="text-muted-foreground">대면 전달을 고르면 주소는 받지 않습니다.</span>
                </td>
                <td className="py-3">주문 확인, 입금 안내와 배송 연락(문자), 상품 발송</td>
              </tr>
              <tr className="border-b border-border">
                <td className="py-3 pr-4">사이트를 방문할 때(자동 수집)</td>
                <td className="py-3 pr-4">IP 주소, 방문한 페이지, 기기·브라우저 정보, 쿠키 식별자, 오류 기록</td>
                <td className="py-3">방문 분석, 반복 주문 등 악용 방지, 오류 수정</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4">
          회원가입은 없습니다. 결제는 계좌이체로만 받아서 카드 정보도 받지 않습니다. 주문할 때 받는 정보는 주문 계약을 이행하는 데
          필요한 것이며, 위의 목적 밖으로 쓰지 않습니다. 마케팅 문자나 광고 메일은 보내지 않습니다.
        </p>

        <H2 id="retention">2. 보관 기간과 파기</H2>
        <ul className="mt-4 list-disc space-y-2 pl-5">
          <li>
            주문 정보: 「전자상거래 등에서의 소비자보호에 관한 법률」에 따라 계약·대금 결제·재화 공급 기록은 5년, 소비자 불만·분쟁
            처리 기록은 3년 보관한 뒤 지웁니다.
          </li>
          <li>요청 횟수 제한에 쓰는 IP 주소: 제한 시간(몇 분)이 지나면 지웁니다.</li>
          <li>데이터베이스 백업: 암호화해서 보관하고, 30일이 지나면 자동으로 지워집니다.</li>
          <li>Google Analytics 데이터: Google에 설정한 보관 기간이 지나면 지워집니다.</li>
        </ul>
        <p className="mt-4">
          보관 기간이 끝난 정보는 다시 살릴 수 없는 방법으로 지웁니다. 종이에 적은 정보(발송 라벨 등)는 파쇄합니다.
        </p>

        <H2 id="processors">3. 처리를 맡기는 곳과 국외 이전</H2>
        <p className="mt-4">
          사이트는 아래 업체의 서비스를 써서 운영합니다. 이 업체들의 서버는 국외(주로 미국)에 있을 수 있어, 해당 정보가 사이트를
          쓰는 동안 인터넷으로 국외에 전송·보관됩니다. 정보는 위 2항의 보관 기간 동안, 또는 해당 서비스 이용을 끝낼 때까지
          보관됩니다. 개인정보를 다른 곳에 팔거나 제공하지 않습니다.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-4 font-medium">업체</th>
                <th className="py-2 pr-4 font-medium">맡기는 일</th>
                <th className="py-2 font-medium">관련 정보</th>
              </tr>
            </thead>
            <tbody className="align-top">
              {processors.map(p => (
                <tr key={p.name} className="border-b border-border">
                  <td className="py-3 pr-4 whitespace-nowrap">{p.name}</td>
                  <td className="py-3 pr-4">{p.task}</td>
                  <td className="py-3">{p.items}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4">
          배송지 주소를 검색할 때는 카카오 우편번호 서비스 창이 열리고, 검색어가 카카오로 전송됩니다. 상품은 택배로 보내며, 이때 이름·전화번호·주소가 택배사에 전달됩니다.
        </p>
        <p className="mt-4">
          국외 이전을 원하지 않으시면 주문하지 않거나 아래 연락처로 요청해 주세요. 이 경우 주문 처리가 어려울 수 있습니다.
        </p>

        <H2 id="cookies">4. 쿠키</H2>
        <p className="mt-4">
          사이트는 방문 분석을 위해 Google Analytics 쿠키를 씁니다. 장바구니는 쿠키가 아니라 이 브라우저 안(로컬 저장소)에만 저장되며,
          주문하기 전에는 서버로 보내지 않습니다. 쿠키는 브라우저 설정에서 막거나 지울 수 있고,{' '}
          <a
            href="https://tools.google.com/dlpage/gaoptout"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Google Analytics 차단 부가기능
          </a>
          으로 분석만 끌 수도 있습니다. 쿠키를 막아도 사이트와 주문은 그대로 이용할 수 있습니다.
        </p>

        <H2 id="rights">5. 이용자의 권리</H2>
        <p className="mt-4">
          자신의 개인정보를 열람하거나 고치거나 지우거나 처리를 멈추도록 요청할 수 있습니다. 아래 메일로 요청하시면 본인임을 확인한
          뒤 10일 안에 처리합니다. 법에 따라 보관해야 하는 주문 기록은 그 기간이 끝날 때까지 지우지 못할 수 있으며, 이 경우 이유를
          알려 드립니다.
        </p>

        <H2 id="security">6. 안전하게 지키는 방법</H2>
        <ul className="mt-4 list-disc space-y-2 pl-5">
          <li>모든 연결은 HTTPS로 암호화합니다.</li>
          <li>주문 정보는 운영자만 비밀번호로 접근할 수 있는 관리 화면에서만 봅니다.</li>
          <li>백업은 암호화해 보관합니다.</li>
        </ul>

        <H2 id="contact">7. 개인정보 보호책임자와 연락처</H2>
        <p className="mt-4">
          개인정보 보호책임자: 이상민(phorage 운영자)
          <br />
          메일:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-2 hover:text-foreground">
            {CONTACT_EMAIL}
          </a>
        </p>
        <p className="mt-4">
          개인정보 침해에 대한 상담이나 신고는 개인정보침해신고센터(국번 없이 118, privacy.kisa.or.kr), 개인정보분쟁조정위원회(1833-6972,
          kopico.go.kr)에도 할 수 있습니다.
        </p>

        <H2 id="changes">8. 방침의 변경</H2>
        <p className="mt-4">
          이 방침을 바꾸면 시행 7일 전에 이 페이지에 알립니다. 이용자의 권리에 중요한 변경이면 30일 전에 알립니다.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">변경 이력: {EFFECTIVE_DATE} 처음 시행.</p>

        <p className="mt-16 text-sm">
          <Link href="/shop" className="underline underline-offset-2 hover:text-foreground">
            샵으로 돌아가기
          </Link>
        </p>
      </article>
    </main>
  );
}
