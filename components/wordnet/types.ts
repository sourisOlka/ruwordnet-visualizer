export interface SynsetItem {
  pos: string;
  def?: string;
  synonyms: string[];
  up: string[][];
  down: string[][];
}

export interface WordFormVariant {
  lemma: string;
  pos: string;
  case: string | null;
}

export interface WordToken {
  index: number;
  text: string;
  isWord: boolean;
  variants?: WordFormVariant[];
  entries?: SynsetItem[];
}
