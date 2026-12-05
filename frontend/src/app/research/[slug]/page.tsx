import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Reveal from '@/components/motion/Reveal';
import ReportChart from '@/components/research/ReportChart';
import { getReport, getReports } from '@/lib/research/load';
import { CLAIM_KIND_LABEL, type Block, type Chart, type ClaimKind, type Report } from '@/lib/research/schema';
import { shareCard } from '@/lib/share-card';
import JsonLd from '@/components/JsonLd';
import { SITE_URL } from '@/lib/site';
import { displayFace } from '@/lib/typography';

// 보고서는 저장소의 파일이라 빌드 때 전부 만든다. 목록에 없는 주소는 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getReports()).map(r => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const report = await getReport((await params).slug);
  if (!report) return { title: 'Report not found' };
  return {
    title: report.title,
    description: report.summary,
    alternates: { canonical: `/research/${report.slug}` },
    ...(report.status === 'draft' ? { robots: { index: false, follow: false } } : {}),
    ...shareCard({
      title: report.title,
      description: report.summary,
      path: `/research/${report.slug}`,
      article: { publishedTime: report.published_at },
      // 같은 폴더의 opengraph-image.tsx. openGraph를 적으면 파일 규약 이미지가 빠지므로 다시 적는다.
      images: [{ url: `/research/${report.slug}/opengraph-image`, width: 1200, height: 630, alt: report.title }],
    }),
  };
}

const fmtDate = (d: string) => d.replaceAll('-', '.');

function SourceRefs({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <span className="ml-1 whitespace-nowrap align-super text-[11px]">
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ' '}
          <a href={`#source-${id}`} className="text-accent hover:underline" aria-label={`출처 ${id}`}>
            [{id}]
          </a>
        </span>
      ))}
    </span>
  );
}

function KindTag({ kind }: { kind?: ClaimKind }) {
  if (!kind) return null;
  return <span className="label-ko mr-2 text-muted-foreground">{CLAIM_KIND_LABEL[kind]}</span>;
}

function ChartFigure({ chart, caption }: { chart: Chart; caption?: string }) {
  const xs = [...new Set(chart.series.flatMap(s => s.data.map(p => p.x)))];
  const value = (si: number, x: string) => chart.series[si].data.find(p => p.x === x)?.y;
  return (
    <figure className="card-hair my-8 p-4 sm:p-6">
      <figcaption className="mb-4 space-y-1">
        <p className="break-keep text-[15px] font-medium text-ink">{chart.title}</p>
        {chart.unit && <p className="text-xs text-muted-foreground">단위: {chart.unit}</p>}
      </figcaption>
      <ReportChart chart={chart} label={`${chart.title} 차트. 아래 '표로 보기'에 같은 값이 있습니다.`} />
      {caption && <p className="mt-4 break-keep text-sm leading-relaxed text-slate">{caption}</p>}
      <p className="mt-3 text-xs text-muted-foreground">
        출처
        <SourceRefs ids={chart.source_ids} />
        {chart.note && <span className="ml-2 break-keep">· {chart.note}</span>}
      </p>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-accent">표로 보기</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="border-b border-hairline text-muted-foreground">
                <th className="py-2 pr-4 font-medium">구분</th>
                {chart.series.map(s => (
                  <th key={s.name} className="py-2 pr-4 font-medium">{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {xs.map(x => (
                <tr key={x} className="border-b border-hairline last:border-0">
                  <td className="py-2 pr-4">{x}</td>
                  {chart.series.map((s, si) => {
                    const v = value(si, x);
                    return (
                      <td key={s.name} className="py-2 pr-4">
                        {typeof v === 'number' ? v.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function BlockView({ block, report }: { block: Block; report: Report }) {
  switch (block.type) {
    case 'heading':
      return <h3 className="mt-10 break-keep text-lg font-semibold text-ink">{block.text}</h3>;
    case 'paragraph':
      return (
        <p className="break-keep text-[15px] leading-[1.85] text-ink-body">
          <KindTag kind={block.kind} />
          {block.text}
          <SourceRefs ids={block.source_ids} />
        </p>
      );
    case 'list':
      return (
        <ul className="list-disc space-y-2 pl-5 text-[15px] leading-[1.8] text-ink-body marker:text-muted-foreground">
          {block.items.map((item, i) => (
            <li key={i} className="break-keep">{item}</li>
          ))}
          {block.source_ids?.length ? (
            <li className="list-none -ml-5 text-xs text-muted-foreground">
              출처<SourceRefs ids={block.source_ids} />
            </li>
          ) : null}
        </ul>
      );
    case 'chart':
      return <ChartFigure chart={report.charts[block.chart_id]} caption={block.caption} />;
    case 'table':
      return (
        <figure className="my-8">
          {block.caption && <figcaption className="mb-3 break-keep text-[15px] font-medium text-ink">{block.caption}</figcaption>}
          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full min-w-[480px] text-left text-sm tabular-nums">
              <thead className="bg-surface text-muted-foreground">
                <tr>
                  {block.columns.map(c => (
                    <th key={c} className="px-3 py-2.5 font-medium">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="border-t border-hairline">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2.5 text-ink-body">
                        {typeof cell === 'number' ? cell.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) : cell ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.source_ids?.length ? (
            <p className="mt-2 text-xs text-muted-foreground">
              출처<SourceRefs ids={block.source_ids} />
            </p>
          ) : null}
        </figure>
      );
    case 'callout':
      return (
        <aside
          className={`border-l-4 bg-surface px-5 py-4 ${block.tone === 'caveat' ? 'border-destructive' : 'border-accent'}`}
        >
          <p className="label-ko mb-1.5 text-muted-foreground">{block.tone === 'caveat' ? '주의' : '참고'}</p>
          <p className="break-keep text-sm leading-relaxed text-ink-body">{block.text}</p>
        </aside>
      );
  }
}

function NoteList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="label-ko text-muted-foreground">{title}</h2>
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-body">
        {items.map((t, i) => (
          <li key={i} className="break-keep">{t}</li>
        ))}
      </ul>
    </section>
  );
}

export default async function ResearchReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const report = await getReport((await params).slug);
  if (!report) notFound();
  const company = [report.company.name_ko ?? report.company.name, report.company.ticker, report.company.market]
    .filter(Boolean)
    .join(' · ');

  return (
    <main className="px-5 sm:px-6 md:px-10 py-12 md:py-20 min-h-screen bg-canvas text-ink-body">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: report.title,
          description: report.summary,
          datePublished: report.published_at,
          dateModified: report.updated_at ?? report.published_at,
          inLanguage: 'ko-KR',
          url: `${SITE_URL}/research/${report.slug}`,
          mainEntityOfPage: `${SITE_URL}/research/${report.slug}`,
          author: { '@type': 'Organization', name: 'phorage', url: SITE_URL },
          publisher: { '@type': 'Organization', name: 'phorage', url: SITE_URL },
          about: { '@type': 'Corporation', name: report.company.name, ...(report.company.ticker ? { tickerSymbol: report.company.ticker } : {}) },
        }}
      />
      <article className="max-w-[760px] mx-auto">
        <Reveal as="header" className="space-y-5 border-b border-hairline pb-8" y={16}>
          <Link href="/research" className="eyebrow text-muted-foreground hover:text-accent transition-colors">
            &larr; Research
          </Link>
          <p className="label-ko pt-4 text-muted-foreground">{company}</p>
          <h1
            className={`${displayFace(report.title)} text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight leading-[1.1] text-ink break-keep`}
          >
            {report.title}
          </h1>
          {report.subtitle && <p className="break-keep text-lg text-slate">{report.subtitle}</p>}
          <p className="break-keep text-[15px] leading-relaxed text-slate">{report.summary}</p>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <div className="flex gap-1.5">
              <dt>발행</dt>
              <dd><time dateTime={report.published_at}>{fmtDate(report.published_at)}</time></dd>
            </div>
            {report.updated_at && (
              <div className="flex gap-1.5">
                <dt>수정</dt>
                <dd><time dateTime={report.updated_at}>{fmtDate(report.updated_at)}</time></dd>
              </div>
            )}
            <div className="flex gap-1.5">
              <dt>데이터 기준</dt>
              <dd>{report.data_as_of}</dd>
            </div>
          </dl>
          {report.status === 'draft' && <span className="chip chip-brick inline-block">초안 (미리보기, 공개되지 않음)</span>}
        </Reveal>

        {report.video && (
          <div className="mt-10 aspect-video overflow-hidden rounded-xl bg-[var(--forest-black)]">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${report.video.youtube_id}`}
              title={report.video.title}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {report.key_metrics.length > 0 && (
          <section className="mt-10" aria-labelledby="key-metrics">
            <h2 id="key-metrics" className="label-ko mb-4 text-muted-foreground">핵심 지표</h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {report.key_metrics.map(m => (
                <div key={m.id} className="card-hair p-4">
                  <dt className="break-keep text-xs text-muted-foreground">{m.label}</dt>
                  <dd className="mt-1.5 text-xl font-semibold tabular-nums text-ink">{m.value}</dd>
                  <dd className="mt-1 text-xs text-muted-foreground">
                    {m.period} · {CLAIM_KIND_LABEL[m.kind]}
                    <SourceRefs ids={m.source_ids} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {report.sections.length > 2 && (
          <nav className="mt-10 border-y border-hairline py-5" aria-label="목차">
            <ol className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {report.sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-ink-body hover:text-accent">
                    <span className="mr-2 tabular-nums text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {report.sections.map(s => (
          <section key={s.id} id={s.id} className="scroll-mt-24 pt-12 md:pt-16">
            <h2 className={`${displayFace(s.title)} mb-6 text-2xl md:text-3xl font-medium tracking-tight text-ink break-keep`}>
              {s.title}
            </h2>
            <div className="space-y-5">
              {s.blocks.map((b, i) => (
                <BlockView key={i} block={b} report={report} />
              ))}
            </div>
          </section>
        ))}

        <div className="mt-16 space-y-8 border-t border-hairline pt-10">
          <NoteList title="가정" items={report.assumptions} />
          <NoteList title="한계" items={report.limitations} />

          <section className="space-y-3" aria-labelledby="sources">
            <h2 id="sources" className="label-ko text-muted-foreground">출처</h2>
            <ol className="space-y-2 text-sm leading-relaxed text-ink-body">
              {report.sources.map(src => (
                <li key={src.id} id={`source-${src.id}`} className="scroll-mt-24 break-keep">
                  <span className="mr-2 tabular-nums text-muted-foreground">[{src.id}]</span>
                  {src.url ? (
                    <a href={src.url} className="link-underline" target="_blank" rel="noopener noreferrer">
                      {src.title}
                    </a>
                  ) : (
                    src.title
                  )}
                  <span className="text-muted-foreground"> · {src.publisher}</span>
                  {src.accessed && <span className="text-muted-foreground"> · {fmtDate(src.accessed)} 확인</span>}
                </li>
              ))}
            </ol>
          </section>

          {report.corrections.length > 0 && (
            <section className="space-y-3">
              <h2 className="label-ko text-muted-foreground">정정 이력</h2>
              <ul className="space-y-2 text-sm text-ink-body">
                {report.corrections.map((c, i) => (
                  <li key={i} className="break-keep">
                    <time dateTime={c.date} className="mr-2 tabular-nums text-muted-foreground">{fmtDate(c.date)}</time>
                    {c.text}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <aside className="border-l-4 border-accent bg-surface px-5 py-5">
            <p className="break-keep text-sm leading-relaxed text-ink-body">
              이 보고서는 공개된 공시와 자료를 바탕으로 한 분석이며 투자 권유가 아닙니다. 사실, 계산, 해석, 가정을 구분해 적었고,
              모든 수치에는 출처를 달았습니다. 틀린 곳을 발견하면 고친 뒤 정정 이력에 남깁니다.
            </p>
          </aside>
        </div>
      </article>

      <div className="h-16 md:h-24" />
    </main>
  );
}
