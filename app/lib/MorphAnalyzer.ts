import Az from 'az';
import path from 'path';

export type WordNetPos = 'N' | 'V' | 'Adj' | 'Adv';

export interface WordFormVariant {
  lemma: string;
  pos: WordNetPos;
  case: string | null;
}

export interface AnalyzedWordToken {
  /** Позиция (порядковый номер) токена в тексте, начиная с 0 */
  index: number;
  /** Исходный токен из текста (например, "Стекло," или "бежала") */
  original: string;
  /** Очищенное слово в нижнем регистре (например, "стекло") или null */
  cleanWord: string | null;
  /** Подходит ли токен для разбора в WordNet (есть хотя бы один вариант n, v, a, r) */
  isSuitable: boolean;
  /** Все подходящие варианты разбора (лемма, часть речи, падеж) */
  variants: WordFormVariant[];
}

export interface TextAnalysisResult {
  /** Полный разбор каждого токена по порядку */
  tokens: AnalyzedWordToken[];
  /** Плоский массив уникальных лемм для одного запроса в БД */
  uniqueLemmas: string[];
}

export class MorphAnalyzer {
  private static initPromise: Promise<void> | null = null;

  /** Инициализирует словари az один раз за время жизни процесса Node.js */
  private static async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = new Promise((resolve) => {
        const dictsPath = path.join(process.cwd(), 'node_modules/az/dicts');
        Az.Morph.init(dictsPath, () => resolve());
      });
    }
    return this.initPromise;
  }

 private static mapPos(post?: string): WordNetPos | null {
    switch (post) {
      case 'NOUN':
        return 'N';
      case 'VERB':
      case 'INFN':
        return 'V';
      case 'ADJF':
      case 'ADJS':
        return 'Adj';
      case 'ADVB':
        return 'Adv';
      default:
        return null;
    }
  }

  /** Вытаскивает слово из токена (убирает запятые, скобки, кавычки по краям) */
  private static extractCleanWord(token: string): string | null {
    const match = token.match(/[а-яА-ЯёЁa-zA-Z-]+/);
    return match && match[0] ? match[0].toLowerCase() : null;
  }

  /**
   * Разбирает текст и возвращает:
   * - tokens: массив объектов по каждому слову с позицией и вариантами
   * - uniqueLemmas: плоский массив уникальных лемм для одного запроса в БД
   */
  public static async analyzeText(text: string): Promise<TextAnalysisResult> {
    await this.ensureInitialized();

    const normalizedText = text.replace(/\s+/g, ' ').trim();
    if (!normalizedText) {
      return { tokens: [], uniqueLemmas: [] };
    }

    const spaceTokens = normalizedText.split(' ');
    const cache = new Map<string, WordFormVariant[]>();
    const allLemmasSet = new Set<string>();

    const tokens: AnalyzedWordToken[] = spaceTokens.map((original, index) => {
      const cleanWord = this.extractCleanWord(original);

      if (!cleanWord) {
        return {
          index,
          original,
          cleanWord: null,
          isSuitable: false,
          variants: [],
        };
      }

      let variants = cache.get(cleanWord);

      if (!variants) {
        const parses = Az.Morph(cleanWord);
        const uniqueVariants = new Map<string, WordFormVariant>();

        for (const parse of parses) {
          const pos = this.mapPos(parse.tag.POST);
          if (!pos) continue;

          const lemma = parse.normalize().word;
          const wordCase = parse.tag.CAse ?? null;
          const key = `${lemma}_${pos}_${wordCase ?? 'none'}`;

          allLemmasSet.add(lemma);

          if (!uniqueVariants.has(key)) {
            uniqueVariants.set(key, {
              lemma,
              pos,
              case: wordCase,
            });
          }
        }

        variants = Array.from(uniqueVariants.values());
        cache.set(cleanWord, variants);
      }

      return {
        index,
        original,
        cleanWord,
        isSuitable: variants.length > 0,
        variants,
      };
    });

    return {
      tokens,
      uniqueLemmas: Array.from(allLemmasSet),
    };
  }
}
