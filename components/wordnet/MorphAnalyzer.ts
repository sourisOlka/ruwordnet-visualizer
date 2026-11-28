export type WordNetPos = 'N' | 'V' | 'Adj' | 'Adv';

export interface WordFormVariant {
  lemma: string;
  pos: WordNetPos;
  case: string | null;
}

export interface AnalyzedWordToken {
  index: number;
  original: string;
  cleanWord: string | null;
  isSuitable: boolean;
  variants: WordFormVariant[];
}

export interface TextAnalysisResult {
  tokens: AnalyzedWordToken[];
  uniqueLemmas: string[];
}

// Объявляем глобальный Az, который появится в window после загрузки скрипта
declare global {
  interface Window {
    Az: any;
  }
}

export class MorphAnalyzer {
  private static initPromise: Promise<void> | null = null;

  /** Загружает /az.min.js как обычный скрипт и инициализирует словари из /dicts */
  public static async ensureInitialized(basePath = ''): Promise<void> {
    if (typeof window === 'undefined') {
      throw new Error('MorphAnalyzer должен вызываться только в браузере');
    }

    if (!this.initPromise) {
      this.initPromise = new Promise((resolve, reject) => {
        const cleanBase = basePath.replace(/\/$/, '');
        const scriptUrl = `${cleanBase}/az.min.js`;
        const dictsPath = `${cleanBase}/dicts`;

        const initAz = () => {
          if (!window.Az) {
            reject(new Error('Не удалось загрузить window.Az'));
            return;
          }
          window.Az.Morph.init(dictsPath, () => resolve());
        };

        // Если скрипт уже загружен ранее — сразу инициализируем словари
        if (window.Az) {
          initAz();
          return;
        }

        // Подключаем скрипт напрямую в <head>, минуя сборщик Next.js
        const script = document.createElement('script');
        script.src = scriptUrl;
        script.async = true;
        script.onload = initAz;
        script.onerror = () => reject(new Error(`Ошибка загрузки скрипта ${scriptUrl}`));
        document.head.appendChild(script);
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

  private static extractCleanWord(token: string): string | null {
    const match = token.match(/[а-яА-ЯёЁa-zA-Z-]+/);
    return match && match[0] ? match[0].toLowerCase() : null;
  }

  public static async analyzeText(
    text: string,
    basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  ): Promise<TextAnalysisResult> {
    await this.ensureInitialized(basePath);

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
        // Используем window.Az.Morph вместо импортированного Az
        const parses = window.Az.Morph(cleanWord);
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
