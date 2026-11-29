import { AnalyzedWordToken, WordFormVariant } from './MorphAnalyzer';

export interface SynsetItem {
  pos: string;
  def?: string;
  synonyms: string[];
  up: string[][];
  down: string[][];
}

export interface WordToken {
  index: number;
  text: string;
  isWord: boolean;
  variants?: WordFormVariant[];
  entries?: SynsetItem[];
}

interface RawSynset {
  p: string;
  t?: string;
  s?: string[];
  u?: string[][];
  d?: string[][];
}

interface ShardData {
  dictionary: Record<string, number[]>;
  synsets: Record<string, RawSynset>;
}

export class WordNetJsonService {
  // Максимальное количество JSON-файлов в памяти браузера
  private static readonly MAX_CACHE_SIZE = 50;
  private static shardCache = new Map<string, ShardData | null>();

  /** Кладет файл в кэш и удаляет самый старый, если превышен лимит */
  private static setCache(key: string, value: ShardData | null): void {
    if (this.shardCache.has(key)) {
      this.shardCache.delete(key);
    } else if (this.shardCache.size >= this.MAX_CACHE_SIZE) {
      // Берем первый (самый старый) ключ из Map и удаляем его
      const oldestKey = this.shardCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.shardCache.delete(oldestKey);
      }
    }
    this.shardCache.set(key, value);
  }

  /** Достает файл из кэша и помечает его как недавно использованный */
  private static getCache(key: string): ShardData | null | undefined {
    if (!this.shardCache.has(key)) return undefined;
    const value = this.shardCache.get(key)!;
    // Переставляем элемент в конец Map, чтобы он не удалился раньше времени
    this.shardCache.delete(key);
    this.shardCache.set(key, value);
    return value;
  }

  /** Вычисляет имя файла по первым 1-2 символам леммы */
  private static getShardKey(lemma?: string): string | null {
    if (!lemma || typeof lemma !== 'string') return null;
    const clean = lemma.toLowerCase().trim();
    if (!clean) return null;
    if (clean.length === 1) return `${clean.charCodeAt(0)}`;
    return `${clean.charCodeAt(0)}-${clean.charCodeAt(1)}`;
  }

  /** Загружает один JSON-файл и сохраняет в ограниченный кэш */
  private static async loadShard(shardKey: string, basePath: string): Promise<ShardData | null> {
    const cached = this.getCache(shardKey);
    if (cached !== undefined) {
      return cached;
    }

    try {
      const cleanBase = basePath.replace(/\/$/, '');
      const response = await fetch(`${cleanBase}/wordnet-data/${shardKey}.json`);

      if (!response.ok) {
        this.setCache(shardKey, null);
        return null;
      }

      const data: ShardData = await response.json();
      this.setCache(shardKey, data);
      return data;
    } catch {
      this.setCache(shardKey, null);
      return null;
    }
  }

  /**
   * Полный аналог вашего POST-роута:
   * принимает результат MorphAnalyzer и возвращает массив WordToken[] с синсетами
   */
  public static async enrichTokens(
    analyzedTokens: AnalyzedWordToken[],
    uniqueLemmas: string[],
    basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  ): Promise<WordToken[]> {
    // 1. Собираем список уникальных JSON-файлов (шардов)
    const neededShardKeys = new Set<string>();
    for (const lemma of uniqueLemmas || []) {
      const key = this.getShardKey(lemma);
      if (key) {
        neededShardKeys.add(key);
      }
    }

    // 2. Параллельно скачиваем все нужные JSON-файлы и складываем в локальную карту для текущего текста
    const loadedShards = new Map<string, ShardData | null>();
    if (neededShardKeys.size > 0) {
      await Promise.all(
        Array.from(neededShardKeys).map(async (key) => {
          const data = await this.loadShard(key, basePath);
          loadedShards.set(key, data);
        })
      );
    }

    // 3. Собираем итоговый массив токенов для фронтенда
    return analyzedTokens.map((token) => {
      if (!token.isSuitable) {
        return {
          index: token.index,
          text: token.original,
          isWord: Boolean(token.cleanWord),
        };
      }

      const matchedSynsetsMap = new Map<number, SynsetItem>();

      for (const variant of token.variants || []) {
        // Защита от пустой или некорректной леммы
        if (!variant?.lemma || typeof variant.lemma !== 'string') continue;

        const cleanLemma = variant.lemma.toLowerCase().trim();
        const shardKey = this.getShardKey(cleanLemma);
        if (!shardKey) continue;

        const shard = loadedShards.get(shardKey);
        if (!shard) continue;

        const ids = shard.dictionary[cleanLemma];
        if (!ids) continue;

        for (const id of ids) {
          const raw = shard.synsets[String(id)];
          if (!raw) continue;

          if (raw.p === variant.pos) {
            matchedSynsetsMap.set(id, {
              pos: raw.p,
              def: raw.t,
              synonyms: raw.s || [],
              up: raw.u || [],
              down: raw.d || [],
            });
          }
        }
      }

      const entries = Array.from(matchedSynsetsMap.values());

      return {
        index: token.index,
        text: token.original,
        isWord: true,
        variants: token.variants,
        entries: entries.length > 0 ? entries : undefined,
      };
    });
  }
}
