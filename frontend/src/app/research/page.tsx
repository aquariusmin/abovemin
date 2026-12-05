import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Reveal from '@/components/motion/Reveal';
import { getReports } from '@/lib/research/load';
import { shareCard } from '@/lib/share-card';
import { displayFace, labelFace } from '@/lib/typography';

const TITLE = 'Research';
const DESCRIPTION = '공시와 재무제표로 한 기업을 끝까지 읽는 기업분석 보고서입니다. 출처와 계산, 가정을 함께 적습니다.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/research', types: { 'application/rss+xml': '/research/rss.xml' } },
  ...shareCard({ title: `${TITLE} | phorage`, description: DESCRIPTION, path: '/research' }),
};

export default async function ResearchIndex() {
  const reports = await getReports();
  // 첫 보고서가 나오기 전에는 이 페이지도 없다(sitemap도 같은 조건).
  if (reports.length === 0) notFound();

  return (
    <main className="px-5 sm:px-6 md:px-10 py-12 md:py-20 min-h-screen bg-canvas text-ink-body">
      <div className="max-w-[960px] mx-auto">
        <Reveal as="header" className="space-y-4 border-b border-hairline pb-8" y={16}>
          <p className="eyebrow eyebrow-marked text-muted-foreground">Company research</p>
          <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight text-ink">{TITLE}</h1>
          <p className="max-w-[620px] break-keep text-[15px] leading-relaxed text-slate">{DESCRIPTION}</p>
        </Reveal>

        <ul className="divide-y divide-[var(--border)]">
          {reports.map(r => (
            <li key={r.slug}>
              <Link href={`/research/${r.slug}`} className="group block py-8 md:py-10">
                <p className={`${labelFace(r.company.name_ko ?? r.company.name)} text-muted-foreground`}>
                  {[r.company.name_ko ?? r.company.name, r.company.ticker].filter(Boolean).join(' · ')}
                  <span aria-hidden> · </span>
                  <time dateTime={r.published_at}>{r.published_at.replaceAll('-', '.')}</time>
                </p>
                <h2
                  className={`${displayFace(r.title)} mt-3 text-2xl md:text-3xl font-medium tracking-tight text-ink break-keep group-hover:text-accent transition-colors`}
                >
                  {r.title}
                </h2>
                <p className="mt-3 max-w-[680px] break-keep text-[15px] leading-relaxed text-slate">{r.summary}</p>
                {r.status === 'draft' && <span className="chip chip-brick mt-4 inline-block">초안 (미리보기)</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
