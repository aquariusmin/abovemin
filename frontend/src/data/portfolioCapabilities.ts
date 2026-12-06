import type { PortfolioLocale } from "@/data/portfolioRouting";

export type PortfolioCapability = {
  title: string;
  body: string;
};

export const portfolioCapabilities: Record<PortfolioLocale, PortfolioCapability[]> = {
  en: [
    { title: "Markets", body: "International trade, macro context, alternative data, and country or industry screening." },
    { title: "Finance", body: "Financial statements, valuation logic, sensitivity checks, and assumption audits." },
    { title: "Analytics", body: "Python, statistics, regression, classification, explainable AI, and survey analysis." },
    { title: "Execution", body: "Dashboards, reports, MVP flows, operating checks, and clear next-step recommendations." },
  ],
  ko: [
    { title: "시장", body: "국제무역과 거시경제를 공부하면서 나라·산업별 자료와 대체 경제지표를 봐 왔어요." },
    { title: "재무", body: "재무제표를 읽고, 가치평가 가정을 바꾸면 결과가 얼마나 달라지는지 비교해요." },
    { title: "분석", body: "Python으로 데이터를 정리하고 회귀·분류모형, SHAP, 설문 통계 같은 방법으로 분석해요." },
    { title: "실행", body: "결과는 보고서와 대시보드로 정리하고, 필요하면 서비스를 직접 만들어서 써 보며 확인해요." },
  ],
};
