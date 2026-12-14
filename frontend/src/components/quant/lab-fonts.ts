import { Fraunces } from "next/font/google";

// Italic Fraunces for Latin accents in /lab headings (renewal tone). Loaded here, not in the root layout,
// so it is preloaded only where it renders. Hangul never takes it: there is no italic Hangul.
export const labItalic = Fraunces({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-lab-italic",
  display: "swap",
});
