import type { LanguageTag } from "@read-frog/definitions"
import type { ThinkingSnapshot } from "@/types/background-stream"
import type { YoudaoDictionaryEntry } from "@/utils/selection-youdao"
import { IconLoader2 } from "@tabler/icons-react"
import { Activity } from "react"
import { Thinking } from "@/components/thinking"
import { CopyButton } from "@/components/ui/selection-popover/copy-button"
import { SelectionSourceContent } from "@/components/ui/selection-popover/selection-source-content"
import { SpeakButton } from "@/components/ui/selection-popover/speak-button"
import { i18n } from "@/utils/i18n"

interface TranslationContentProps {
  selectionContent: string | null | undefined
  translatedText: string | undefined
  dictionaryEntry: YoudaoDictionaryEntry | null
  targetLanguage: LanguageTag
  isTranslating: boolean
  thinking: ThinkingSnapshot | null
}

function DictionaryContent({ entry }: { entry: YoudaoDictionaryEntry }) {
  return (
    <div className="space-y-3 text-sm [overflow-wrap:anywhere]">
      {(entry.ukPhonetic || entry.usPhonetic) && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
          {entry.ukPhonetic && (
            <span>
              {i18n.t("options.selectionToolbar.youdao.uk")} /{entry.ukPhonetic}/
            </span>
          )}
          {entry.usPhonetic && (
            <span>
              {i18n.t("options.selectionToolbar.youdao.us")} /{entry.usPhonetic}/
            </span>
          )}
        </div>
      )}
      {entry.summary && <p>{entry.summary}</p>}
      <ul className="space-y-1.5">
        {entry.definitions.map((definition) => (
          <li key={definition}>{definition}</li>
        ))}
      </ul>
      {entry.inflections.length > 0 && (
        <dl className="flex flex-wrap gap-x-3 gap-y-1 border-t pt-2 text-xs">
          {entry.inflections.map(({ name, value }) => (
            <div key={name} className="flex flex-wrap gap-x-1">
              <dt className="text-muted-foreground">{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export function TranslationContent({
  selectionContent,
  translatedText,
  dictionaryEntry,
  targetLanguage,
  isTranslating,
  thinking,
}: TranslationContentProps) {
  const showLoadingIndicator = isTranslating && !thinking && !translatedText
  const showStreamingIndicator = isTranslating && !thinking && translatedText
  return (
    <div className="p-4">
      <SelectionSourceContent
        text={dictionaryEntry?.headword ?? selectionContent}
        separatorClassName="mb-3"
      />
      <div className="space-y-2">
        {thinking && <Thinking status={thinking.status} content={thinking.text} />}
        {dictionaryEntry ? (
          <DictionaryContent entry={dictionaryEntry} />
        ) : (
          <p className="text-sm [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
            {showLoadingIndicator && (
              <IconLoader2 className="inline size-4 animate-spin" strokeWidth={1.6} />
            )}
            {translatedText}
            {showStreamingIndicator && " ●"}
          </p>
        )}
        <Activity mode={translatedText ? "visible" : "hidden"}>
          <div className="flex items-center gap-1">
            <CopyButton text={translatedText} />
            <SpeakButton text={translatedText} language={targetLanguage} />
          </div>
        </Activity>
      </div>
    </div>
  )
}
