// RUles for code formatting
export type CodeLanguage = 'javascript' | 'cpp';

export type TokenKind =
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'type'
  | 'function'
  | 'property'
  | 'constant'
  | 'punctuation'
  | 'plain';

export type Token = { readonly kind: TokenKind; readonly text: string };

const KEYWORDS: Record<CodeLanguage, ReadonlySet<string>> = {
  javascript: new Set(['import', 'from', 'as', 'const', 'let', 'var', 'new', 'return', 'true', 'false', 'null', 'this']),
  cpp: new Set(['const', 'auto', 'float', 'int', 'return', 'true', 'false', 'nullptr']),
};

const CPP_TYPES: ReadonlySet<string> = new Set(['mat4', 'vec3', 'vec4']);

type Rule = { readonly kind: TokenKind | 'word'; readonly pattern: RegExp };

const SHARED_RULES: readonly Rule[] = [
  { kind: 'comment', pattern: /\/\/[^\n]*/y },
  { kind: 'string', pattern: /'[^'\n]*'|"[^"\n]*"/y },
  { kind: 'number', pattern: /\d+(?:\.\d*)?(?:[eE][+-]?\d+)?f?/y },
  { kind: 'word', pattern: /[A-Za-z_$][\w$]*/y },
  { kind: 'plain', pattern: /\s+/y },
];

const CPP_RULES: readonly Rule[] = [
  { kind: 'keyword', pattern: /#[a-z]+/y },
  { kind: 'string', pattern: /<[\w./]+>/y },
];

function classifyWord(
  word: string,
  before: string,
  after: string,
  previous: TokenKind | null,
  language: CodeLanguage,
): TokenKind {
  if (KEYWORDS[language].has(word)) return 'keyword';
  if (after.startsWith('::')) return 'type';
  if (/^[A-Z][A-Z0-9]*_[A-Z0-9_]*$/.test(word)) return 'constant';
  if (/^[A-Z]/.test(word)) return 'type';
  if (language === 'cpp' && CPP_TYPES.has(word)) return 'type';
  if (after.startsWith('(')) return language === 'cpp' && previous === 'type' ? 'plain' : 'function';
  if (before === '.') return 'property';
  return 'plain';
}

export function tokenize(code: string, language: CodeLanguage): Token[] {
  const rules = language === 'cpp' ? [...CPP_RULES, ...SHARED_RULES] : SHARED_RULES;
  const tokens: Token[] = [];
  let position = 0;
  let previous: TokenKind | null = null;

  while (position < code.length) {
    let matched = false;
    for (const rule of rules) {
      rule.pattern.lastIndex = position;
      const match = rule.pattern.exec(code);
      if (!match) continue;
      const text = match[0];
      const end = position + text.length;
      const kind: TokenKind =
        rule.kind === 'word'
          ? classifyWord(text, code.charAt(position - 1), code.slice(end, end + 2), previous, language)
          : rule.kind;
      tokens.push({ kind, text });
      if (kind !== 'plain' || text.trim() !== '') previous = kind;
      position += text.length;
      matched = true;
      break;
    }
    if (!matched) {
      tokens.push({ kind: 'punctuation', text: code.charAt(position) });
      previous = 'punctuation';
      position += 1;
    }
  }
  return tokens;
}
