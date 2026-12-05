import { SITE_URL } from '@/lib/site';
import { getReports } from '@/lib/research/load';

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// 보고서는 저장소의 파일이라 배포마다 다시 만들면 된다. 네이버 서치어드바이저에 제출하는 피드.
export const dynamic = 'force-static';

const rfc822 = (isoDate: string) => new Date(`${isoDate}T09:00:00+09:00`).toUTCString();

export async function GET() {
  // getReports()는 공개된 보고서만 돌려준다(초안은 RESEARCH_SHOW_DRAFTS=1일 때만).
  const reports = [...(await getReports())].sort((a, b) => b.published_at.localeCompare(a.published_at));
  const updated = reports.map(r => r.updated_at ?? r.published_at).sort().at(-1);

  const items = reports
    .map(r => {
      const url = `${SITE_URL}/research/${r.slug}`;
      const company = r.company.name_ko ?? r.company.name;
      return `    <item>
      <title>${escapeXml(r.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(r.published_at)}</pubDate>
      <category>${escapeXml(company)}</category>
      <description>${escapeXml(r.summary)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>phorage — Research</title>
    <link>${SITE_URL}/research</link>
    <description>공시와 재무제표로 한 기업을 끝까지 읽는 기업분석 보고서입니다.</description>
    <language>ko</language>
    <atom:link href="${SITE_URL}/research/rss.xml" rel="self" type="application/rss+xml"/>${
      updated ? `\n    <lastBuildDate>${rfc822(updated)}</lastBuildDate>` : ''
    }
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
