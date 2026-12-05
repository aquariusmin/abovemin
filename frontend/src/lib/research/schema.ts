import { z } from 'zod';

/**
 * 기업분석 보고서 한 편의 공개본 형식(`content/research/<slug>/report.json`).
 * 형식 설명은 `content/research/README.md`. 기업분석 프로젝트의 내보내기 도구가
 * 이 형식으로 파일을 만들고, 빌드와 `npm test`가 이 스키마로 검사한다.
 *
 * 글은 모두 평문이다. HTML과 마크다운은 해석하지 않는다.
 */
export const RESEARCH_SCHEMA_ID = 'phorage.research/v1';

export const RESEARCH_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const Text = z.string().trim().min(1).max(4000);
const Short = z.string().trim().min(1).max(200);
const Id = z.string().regex(ID_RE);
const IsoDate = z.string().regex(DATE_RE);
const SourceIds = z.array(Id).max(20).optional();

/** 문장의 성격. 영상과 같은 원칙으로 사실·계산·해석·가정을 구분해 보여 준다. */
export const CLAIM_KINDS = ['fact', 'calc', 'interpretation', 'assumption'] as const;
export const ClaimKind = z.enum(CLAIM_KINDS);
export type ClaimKind = z.infer<typeof ClaimKind>;

export const CLAIM_KIND_LABEL: Record<ClaimKind, string> = {
  fact: '사실',
  calc: '계산',
  interpretation: '해석',
  assumption: '가정',
};

const Paragraph = z.object({
  type: z.literal('paragraph'),
  text: Text,
  kind: ClaimKind.optional(),
  source_ids: SourceIds,
});

const Heading = z.object({ type: z.literal('heading'), text: Short });

const List = z.object({
  type: z.literal('list'),
  items: z.array(Text).min(1).max(30),
  source_ids: SourceIds,
});

const ChartRef = z.object({
  type: z.literal('chart'),
  chart_id: Id,
  caption: Text.optional(),
});

const Cell = z.union([z.string().max(200), z.number(), z.null()]);
const Table = z.object({
  type: z.literal('table'),
  caption: Short.optional(),
  columns: z.array(Short).min(1).max(12),
  rows: z.array(z.array(Cell)).min(1).max(60),
  source_ids: SourceIds,
});

const Callout = z.object({
  type: z.literal('callout'),
  tone: z.enum(['note', 'caveat']),
  text: Text,
});

export const Block = z.discriminatedUnion('type', [Paragraph, Heading, List, ChartRef, Table, Callout]);
export type Block = z.infer<typeof Block>;

const Point = z.object({ x: z.string().min(1).max(40), y: z.number().nullable() });

export const Chart = z.object({
  type: z.enum(['line', 'bar']),
  title: Short,
  /** 축과 툴팁에 붙는 단위. 예: "USD bn", "%", "배" */
  unit: z.string().max(20).default(''),
  series: z
    .array(z.object({ name: Short, data: z.array(Point).min(1).max(120) }))
    .min(1)
    .max(5),
  source_ids: z.array(Id).min(1).max(20),
  note: Text.optional(),
});
export type Chart = z.infer<typeof Chart>;

const KeyMetric = z.object({
  id: Id,
  label: Short,
  value: z.string().min(1).max(40),
  period: z.string().min(1).max(40),
  kind: ClaimKind.default('fact'),
  source_ids: SourceIds,
});

const Source = z.object({
  id: Id,
  title: Short,
  publisher: Short,
  url: z.url({ protocol: /^https$/ }).optional(),
  accessed: IsoDate.optional(),
});

const Section = z.object({
  id: Id,
  title: Short,
  blocks: z.array(Block).min(1).max(200),
});

const HAS_DIGIT = /\d/;

/** 블록에 숫자가 있는가. 표는 숫자 칸이나 숫자가 든 글자 칸이 하나라도 있으면 그렇다(머리글은 보지 않는다). */
export function blockHasNumber(b: Block): boolean {
  switch (b.type) {
    case 'paragraph':
      return HAS_DIGIT.test(b.text);
    case 'list':
      return b.items.some(item => HAS_DIGIT.test(item));
    case 'table':
      return b.rows.some(row => row.some(cell => typeof cell === 'number' || (typeof cell === 'string' && HAS_DIGIT.test(cell))));
    default:
      return false;
  }
}

export const Report = z
  .object({
    schema: z.literal(RESEARCH_SCHEMA_ID),
    slug: z.string().regex(RESEARCH_SLUG_RE).max(80),
    status: z.enum(['draft', 'published']),
    title: Short,
    subtitle: Short.optional(),
    /** 목록·공유 카드·검색 설명에 쓰는 두세 문장 */
    summary: z.string().trim().min(1).max(400),
    company: z.object({
      name: Short,
      name_ko: Short.optional(),
      ticker: z.string().max(20).optional(),
      market: z.string().max(40).optional(),
      country: z.string().max(40).optional(),
    }),
    published_at: IsoDate,
    updated_at: IsoDate.optional(),
    /** 데이터 기준 시점. 예: "FY2025 (2025-08-31)" */
    data_as_of: Short,
    video: z
      .object({ youtube_id: z.string().regex(/^[A-Za-z0-9_-]{11}$/), title: Short })
      .optional(),
    key_metrics: z.array(KeyMetric).max(12).default([]),
    sections: z.array(Section).min(1).max(20),
    charts: z.record(Id, Chart).default({}),
    sources: z.array(Source).min(1).max(200),
    assumptions: z.array(Text).max(40).default([]),
    limitations: z.array(Text).max(40).default([]),
    corrections: z.array(z.object({ date: IsoDate, text: Text })).max(50).default([]),
  })
  .superRefine((r, ctx) => {
    const sourceIds = new Set(r.sources.map(s => s.id));
    const seen = new Set<string>();
    r.sources.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', path: ['sources', i, 'id'], message: `출처 id 중복: ${s.id}` });
      seen.add(s.id);
    });
    const checkSources = (ids: string[] | undefined, path: (string | number)[]) => {
      ids?.forEach((id, i) => {
        if (!sourceIds.has(id)) ctx.addIssue({ code: 'custom', path: [...path, i], message: `없는 출처: ${id}` });
      });
    };
    r.key_metrics.forEach((m, i) => checkSources(m.source_ids, ['key_metrics', i, 'source_ids']));
    Object.entries(r.charts).forEach(([id, c]) => checkSources(c.source_ids, ['charts', id, 'source_ids']));
    const sectionIds = new Set<string>();
    r.sections.forEach((s, si) => {
      if (sectionIds.has(s.id)) ctx.addIssue({ code: 'custom', path: ['sections', si, 'id'], message: `섹션 id 중복: ${s.id}` });
      sectionIds.add(s.id);
      s.blocks.forEach((b, bi) => {
        const path = ['sections', si, 'blocks', bi];
        if (b.type === 'chart' && !(b.chart_id in r.charts)) {
          ctx.addIssue({ code: 'custom', path: [...path, 'chart_id'], message: `없는 차트: ${b.chart_id}` });
        }
        if (b.type === 'table') {
          b.rows.forEach((row, ri) => {
            if (row.length !== b.columns.length) {
              ctx.addIssue({ code: 'custom', path: [...path, 'rows', ri], message: `열 수가 ${b.columns.length}이 아님` });
            }
          });
        }
        if ('source_ids' in b) checkSources(b.source_ids, [...path, 'source_ids']);
        // 모든 수치에 출처: 숫자가 들어간 문단·목록·표는 출처가 있어야 한다.
        // 소제목과 주의 상자는 출처 필드가 없으므로 대상이 아니다.
        if ((b.type === 'paragraph' || b.type === 'list' || b.type === 'table') && !b.source_ids?.length && blockHasNumber(b)) {
          ctx.addIssue({ code: 'custom', path: [...path, 'source_ids'], message: '숫자가 있는 블록에는 source_ids가 필요합니다' });
        }
      });
    });
  });

export type Report = z.infer<typeof Report>;
