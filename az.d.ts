declare module 'az' {
  interface MorphTag {
    POST?: string;
    CAse?: string;
    NMbr?: string;
    GNdr?: string;
    [key: string]: unknown;
  }

  interface MorphParse {
    word: string;
    tag: MorphTag;
    normalize(): MorphParse;
  }

  interface AzStatic {
    Morph: {
      (word: string): MorphParse[];
      init(dictsPath: string, callback: () => void): void;
    };
    Tokens: (text: string) => {
      done: (types?: string[]) => Array<{ toString(): string; type: string }>;
    };
  }

  const Az: AzStatic;
  export default Az;
}
