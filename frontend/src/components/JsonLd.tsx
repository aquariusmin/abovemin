/**
 * 구조화 데이터(schema.org JSON-LD). JSON.stringify는 `<`를 이스케이프하지 않으므로
 * 값 안의 "</script>"가 요소를 닫지 못하게 바꿔 쓴다.
 */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
  );
}
