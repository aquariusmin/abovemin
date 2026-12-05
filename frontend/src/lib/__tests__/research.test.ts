import { describe, expect, it } from 'vitest';
import { parseReport, readAllReports, reportSlugs } from '@/lib/research/load';
import { Report } from '@/lib/research/schema';

// 형식 검사용 가짜 보고서. 실제 기업의 수치가 아니다.
const valid = () => ({
  schema: 'phorage.research/v1',
  slug: 'example-co',
  status: 'published',
  title: '예시 회사 분석',
  summary: '형식 검사용 예시입니다.',
  company: { name: 'Example Co', ticker: 'EXM' },
  published_at: '2026-12-01',
  data_as_of: 'FY2025',
  key_metrics: [{ id: 'm1', label: '매출', value: '100', period: 'FY2025', source_ids: ['S1'] }],
  sections: [
    {
      id: 'intro',
      title: '개요',
      blocks: [
        { type: 'paragraph', text: '첫 문단', kind: 'fact', source_ids: ['S1'] },
        { type: 'chart', chart_id: 'rev' },
        { type: 'table', columns: ['연도', '값'], rows: [['2025', 1]], source_ids: ['S1'] },
      ],
    },
  ],
  charts: {
    rev: { type: 'bar', title: '매출', unit: 'USD bn', series: [{ name: '매출', data: [{ x: '2025', y: 1 }] }], source_ids: ['S1'] },
  },
  sources: [{ id: 'S1', title: '연차보고서', publisher: 'Example', url: 'https://example.com/10k' }],
});

describe('research report schema', () => {
  it('accepts a well-formed report and fills defaults', () => {
    const r = Report.parse(valid());
    expect(r.key_metrics[0].kind).toBe('fact');
    expect(r.assumptions).toEqual([]);
  });

  it('rejects a source id that is not listed', () => {
    const bad = valid();
    bad.sections[0].blocks[0] = { type: 'paragraph', text: 'x', kind: 'fact', source_ids: ['S9'] };
    const res = Report.safeParse(bad);
    expect(res.success).toBe(false);
    expect(res.error?.issues.some(i => i.message.includes('S9'))).toBe(true);
  });

  it('rejects a chart block whose chart does not exist', () => {
    const bad = valid();
    bad.sections[0].blocks[1] = { type: 'chart', chart_id: 'missing' };
    expect(Report.safeParse(bad).success).toBe(false);
  });

  it('rejects a table row with the wrong number of cells', () => {
    const bad = valid();
    bad.sections[0].blocks[2] = { type: 'table', columns: ['a', 'b'], rows: [['only one']], source_ids: ['S1'] };
    expect(Report.safeParse(bad).success).toBe(false);
  });

  it('rejects non-https source links', () => {
    const bad = valid();
    bad.sources[0].url = 'javascript:alert(1)';
    expect(Report.safeParse(bad).success).toBe(false);
    bad.sources[0].url = 'http://example.com';
    expect(Report.safeParse(bad).success).toBe(false);
  });

  it('requires sources on paragraphs, lists and tables that contain numbers', () => {
    const withBlock = (block: unknown) => {
      const r = valid();
      (r.sections[0].blocks as unknown[]).push(block);
      return Report.safeParse(r);
    };
    expect(withBlock({ type: 'paragraph', text: '매출은 12% 늘었습니다.' }).success).toBe(false);
    expect(withBlock({ type: 'list', items: ['숫자 없음', '회원 8,410만 명'] }).success).toBe(false);
    expect(withBlock({ type: 'table', columns: ['연도'], rows: [['FY2025']] }).success).toBe(false);
    expect(withBlock({ type: 'table', columns: ['값'], rows: [[3.5]] }).success).toBe(false);
    // 숫자가 없으면 출처 없이도 된다. 소제목과 주의 상자는 대상이 아니다.
    expect(withBlock({ type: 'paragraph', text: '숫자가 없는 해석 문단입니다.', kind: 'interpretation' }).success).toBe(true);
    expect(withBlock({ type: 'heading', text: '2025년 이후' }).success).toBe(true);
    expect(withBlock({ type: 'callout', tone: 'note', text: '이 11%는 온라인만의 비중이 아닙니다.' }).success).toBe(true);
    expect(withBlock({ type: 'paragraph', text: '매출은 12% 늘었습니다.', source_ids: ['S1'] }).success).toBe(true);
  });

  it('rejects an unknown schema version', () => {
    expect(Report.safeParse({ ...valid(), schema: 'phorage.research/v2' }).success).toBe(false);
  });
});

describe('research report files', () => {
  it('every report in content/research is valid', async () => {
    // 실제 콘텐츠 폴더. 형식이 틀린 파일이 있으면 여기서 파일 위치와 필드가 나온다.
    await expect(readAllReports()).resolves.toBeInstanceOf(Array);
  });

  it('skips _ folders and plain files', () => {
    const dir = (name: string) => ({ name, isDirectory: () => true });
    const file = (name: string) => ({ name, isDirectory: () => false });
    expect(reportSlugs([dir('_wip'), dir('example-co'), file('README.md')])).toEqual(['example-co']);
  });

  it('requires the folder name to match the slug', () => {
    expect(parseReport('example-co', JSON.stringify(valid())).slug).toBe('example-co');
    expect(() => parseReport('other-name', JSON.stringify(valid()))).toThrow(/폴더 이름/);
  });

  it('names the file and field when a report is broken', () => {
    expect(() => parseReport('example-co', '{ not json')).toThrow(/example-co\/report.json: JSON이 아닙니다/);
    expect(() => parseReport('example-co', JSON.stringify({ ...valid(), title: '' }))).toThrow(/title/);
  });
});
