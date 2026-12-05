import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Report } from './schema';

// 보고서는 저장소의 파일이다. 빌드할 때 읽고, 형식이 틀리면 빌드가 실패한다.
// 경로는 `path.join(process.cwd(), 'content', 'research', …)`로 매번 그대로 적는다.
// 변수로 넘기면 Turbopack이 경로를 좁히지 못해 프로젝트 전체를 서버 번들에 싣는다.

/** 초안은 공개하지 않는다. 로컬에서 미리 보려면 `RESEARCH_SHOW_DRAFTS=1`. */
const showDrafts = () => process.env.RESEARCH_SHOW_DRAFTS === '1' && process.env.VERCEL_ENV !== 'production';

/** `_`로 시작하는 폴더(작업 중)와 파일은 건너뛴다. */
export function reportSlugs(entries: { name: string; isDirectory(): boolean }[]): string[] {
  return entries.filter(e => e.isDirectory() && !e.name.startsWith('_')).map(e => e.name);
}

/** 파일 내용을 검사한다. 오류 메시지에 파일 위치와 틀린 필드를 담는다. */
export function parseReport(slug: string, raw: string): Report {
  const where = `content/research/${slug}/report.json`;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    throw new Error(`${where}: JSON이 아닙니다 (${(e as Error).message})`);
  }
  const parsed = Report.safeParse(json);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`${where} 형식 오류\n${issues}`);
  }
  if (parsed.data.slug !== slug) {
    throw new Error(`${where}: slug(${parsed.data.slug})가 폴더 이름과 다릅니다`);
  }
  return parsed.data;
}

export async function readAllReports(): Promise<Report[]> {
  const entries = await readdir(path.join(process.cwd(), 'content', 'research'), { withFileTypes: true }).catch(
    () => [],
  );
  const reports = await Promise.all(
    reportSlugs(entries).map(async slug =>
      parseReport(slug, await readFile(path.join(process.cwd(), 'content', 'research', slug, 'report.json'), 'utf8')),
    ),
  );
  return reports.sort((a, b) => b.published_at.localeCompare(a.published_at));
}

/** 공개 목록. 최신순. */
export async function getReports(): Promise<Report[]> {
  const all = await readAllReports();
  return showDrafts() ? all : all.filter(r => r.status === 'published');
}

export async function getReport(slug: string): Promise<Report | null> {
  return (await getReports()).find(r => r.slug === slug) ?? null;
}
