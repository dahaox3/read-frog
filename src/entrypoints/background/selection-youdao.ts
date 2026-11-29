import type { YoudaoDictionaryEntry, YoudaoSelectionResult } from "@/utils/selection-youdao"
import { decodeHTML } from "entities"
import { z } from "zod"

// Permit apostrophes, hyphens, and dotted initialisms within a single word.
const SINGLE_WORD =
  /^(?:[A-Z](?:\.[A-Z])+\.?|[\p{Script=Latin}\p{M}]+(?:['’\u2010\u2011-][\p{Script=Latin}\p{M}]+)*)$/iu
const OUTER_PUNCTUATION = /^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu
const MAX_SELECTION_LENGTH = 1500
const TRANSLATION_PARAGRAPH = /<p\b[^>]*\sclass="trans-content"[^>]*>([\s\S]*?)<\/p>/

const ChineseDictionarySchema = z.object({
  ec: z
    .object({
      word: z.array(
        z.object({
          "return-phrase": z.object({ l: z.object({ i: z.string() }) }).optional(),
          ukphone: z.string().optional(),
          usphone: z.string().optional(),
          trs: z
            .array(
              z.object({
                tr: z.array(z.object({ l: z.object({ i: z.array(z.string()) }) })),
              }),
            )
            .optional(),
          wfs: z
            .array(
              z.object({
                wf: z.object({ name: z.string(), value: z.string() }),
              }),
            )
            .optional()
            .catch(undefined),
        }),
      ),
    })
    .optional(),
  aiDefinition: z
    .object({
      words: z.array(z.object({ content: z.string() })),
    })
    .optional()
    .catch(undefined),
})

function resultText(html: string | undefined) {
  return decodeHTML((html ?? "").replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, "")).trim()
}

function parseYoudaoDictionary(data: unknown, text: string): YoudaoDictionaryEntry | null {
  const parsed = ChineseDictionarySchema.safeParse(data)
  const word = parsed.data?.ec?.word[0]
  const definitions = word?.trs
    ?.flatMap(({ tr }) => tr.flatMap(({ l }) => l.i))
    .map((definition) => decodeHTML(definition).trim())
    .filter(Boolean)
  if (!word || !definitions?.length) return null

  return {
    headword: word["return-phrase"]?.l.i || text,
    ukPhonetic: word.ukphone,
    usPhonetic: word.usphone,
    summary: resultText(parsed.data?.aiDefinition?.words[0]?.content.split(/\r?\n\s*\r?\n/, 1)[0]),
    definitions: [...new Set(definitions)],
    inflections: word.wfs?.map(({ wf }) => wf) ?? [],
  }
}

async function fetchYoudao(url: URL, signal: AbortSignal) {
  const response = await fetch(url, { credentials: "omit", redirect: "error", signal })
  if (!response.ok) throw new Error(`Youdao request failed (HTTP ${response.status}).`)
  return response
}

async function lookupDictionary(text: string, signal: AbortSignal) {
  const url = new URL("https://dict.youdao.com/jsonapi")
  url.search = new URLSearchParams({ q: text, le: "en" }).toString()
  const response = await fetchYoudao(url, signal)
  return parseYoudaoDictionary(await response.json(), text)
}

export async function translateWithYoudao(
  selection: string,
): Promise<YoudaoSelectionResult | null> {
  const text = selection.trim()
  if (!text || text.length > MAX_SELECTION_LENGTH) return null

  const signal = AbortSignal.timeout(12_000)
  const word = text.replace(OUTER_PUNCTUATION, "")
  const isSingleWord = SINGLE_WORD.test(word)
  if (isSingleWord) {
    const entry = await lookupDictionary(word, signal)
    if (entry) return { kind: "dictionary", entry }
  }

  // The public results page renders machine translations on the server.
  const url = new URL("https://www.youdao.com/result")
  url.search = new URLSearchParams({ word: text, lang: "en" }).toString()
  const page = await fetchYoudao(url, signal)
  const translated = resultText(TRANSLATION_PARAGRAPH.exec(await page.text())?.[1])
  if (translated) return { kind: "translation", text: translated }

  // Youdao displays familiar phrases such as "Where are you going?" in its dictionary.
  if (!isSingleWord) {
    const entry = await lookupDictionary(text, signal)
    const gloss = entry?.definitions[0]
    if (gloss) return { kind: "translation", text: gloss.replace(/^[a-z]+\.\s+/i, "") }
  }
  return null
}
