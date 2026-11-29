import type { Config } from "@/types/config/config"

export const YOUDAO_SELECTION_PROVIDER_ID = "youdao-selection"

export interface YoudaoSelectionProviderRef {
  kind: "youdao"
  id: typeof YOUDAO_SELECTION_PROVIDER_ID
  name: string
}

export interface YoudaoDictionaryEntry {
  headword: string
  ukPhonetic?: string
  usPhonetic?: string
  summary?: string
  definitions: string[]
  inflections: { name: string; value: string }[]
}

export type YoudaoSelectionResult =
  | { kind: "translation"; text: string }
  | { kind: "dictionary"; entry: YoudaoDictionaryEntry }

export function isYoudaoSelection(text: string, { sourceCode, targetCode }: Config["language"]) {
  if (targetCode !== "zh-Hans" || (sourceCode !== "auto" && sourceCode !== "en")) return false
  const letters = text.match(/\p{L}/gu)
  return letters?.every((letter) => /\p{Script=Latin}/u.test(letter)) ?? false
}
