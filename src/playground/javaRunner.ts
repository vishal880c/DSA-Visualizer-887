export interface JavaRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  runtimeMs: number;
}

function stripJavaTypesToJs(rawJava: string): string {
  // Remove package & import lines
  let code = rawJava
    .replace(/^\s*package\s+[^;]+;/gm, '')
    .replace(/^\s*import\s+[^;]+;/gm, '');

  // Strip single-line comments carefully? Keep // comments as JS comments!
  // Extract inner static methods or class body
  const classMatch = code.match(/(?:public\s+)?class\s+\w+\s*\{([\s\S]*)\}\s*$/);
  if (classMatch) {
    code = classMatch[1];
  }

  // Replace Java method signatures with JS functions
  code = code.replace(
    /(?:public|private|protected)?\s*(?:static\s+)?(?:void|int\[\]\[\]|int\[\]|String\[\]|double\[\]|boolean\[\]|int|long|double|float|boolean|char|String|List<[^>]+>|ArrayList<[^>]+>|Map<[^>]+>|HashMap<[^>]+>|Set<[^>]+>|HashSet<[^>]+>|Stack<[^>]+>|Queue<[^>]+>|PriorityQueue<[^>]+>)\s+(\w+)\s*\(([^)]*)\)\s*\{/g,
    (_m, name, params) => {
      const cleanParams = String(params)
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          const parts = p.replace(/<[^>]+>/g, '').replace(/\[\]/g, '').trim().split(/\s+/);
          return parts[parts.length - 1];
        })
        .join(', ');
      return `function ${name}(${cleanParams}) {`;
    },
  );

  // Replace new int[]{...} and new String[]{...}
  code = code.replace(/new\s+(?:int|long|double|String|boolean|char)\[\]\s*\{([^}]*)\}/g, '[$1]');
  // Replace new int[n][m] -> __make2D(n, m, 0)
  code = code.replace(/new\s+(?:int|long|double|boolean)\[([^\]]+)\]\[([^\]]+)\]/g, '__make2D($1, $2)');
  // Replace new int[n] -> new Array(n).fill(0)
  code = code.replace(/new\s+(?:int|long|double)\[([^\]]+)\]/g, 'new Array($1).fill(0)');
  code = code.replace(/new\s+boolean\[([^\]]+)\]/g, 'new Array($1).fill(false)');
  code = code.replace(/new\s+String\[([^\]]+)\]/g, 'new Array($1).fill("")');

  // Replace ArrayList / HashMap / HashSet / Stack / Queue / PriorityQueue / StringBuilder constructors
  code = code
    .replace(/new\s+ArrayList(?:<[^>]*>)?\s*\(\s*\)/g, '[]')
    .replace(/new\s+ArrayList(?:<[^>]*>)?\s*\(([^)]+)\)/g, '[...($1)]')
    .replace(/new\s+HashMap(?:<[^>]*>)?\s*\(\s*\)/g, 'new __JMap()')
    .replace(/new\s+HashSet(?:<[^>]*>)?\s*\(\s*\)/g, 'new __JSet()')
    .replace(/new\s+Stack(?:<[^>]*>)?\s*\(\s*\)/g, 'new __JStack()')
    .replace(/new\s+(?:LinkedList|ArrayDeque)(?:<[^>]*>)?\s*\(\s*\)/g, 'new __JQueue()')
    .replace(/new\s+PriorityQueue(?:<[^>]*>)?\s*\(([^)]*)\)/g, 'new __JPQ($1)')
    .replace(/new\s+StringBuilder\s*\(([^)]*)\)/g, 'new __JSB($1)')
    .replace(/new\s+Scanner\s*\(\s*System\.in\s*\)/g, 'new __JScanner(__stdin)');

  // Replace array initializer declarations: int[] a = {1,2,3};
  code = code.replace(
    /(?:int|long|double|float|boolean|char|String)\[\](?:\[\])?\s+(\w+)\s*=\s*\{([^}]*)\}/g,
    'let $1 = [$2]',
  );

  // Replace typed variable declarations in for-each loops: for (int x : arr) -> for (let x of arr)
  code = code.replace(
    /for\s*\(\s*(?:final\s+)?(?:int|long|double|float|boolean|char|String|Integer|Character|var|List<[^>]+>)\s+(\w+)\s*:\s*([^)]+)\)/g,
    'for (let $1 of $2)',
  );

  // Preserve Java integer division truncation for `int x = ... / ...;` and `long x = ... / ...;`
  code = code.replace(
    /\b(?:final\s+)?(?:int|long)\s+(\w+)\s*=\s*([^;\n]+);/g,
    (full, name: string, expr: string) => {
      if (!expr.includes('/') || expr.includes('//') || expr.includes('"')) return full;
      let depth = 0;
      for (const ch of expr) {
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth--;
        else if (ch === ',' && depth === 0) return full;
      }
      return `let ${name} = Math.trunc(${expr});`;
    },
  );

  // Replace typed local variable declarations
  code = code.replace(
    /\b(?:final\s+)?(?:List<[^>]+>|ArrayList<[^>]+>|Map<[^>]+>|HashMap<[^>]+>|Set<[^>]+>|HashSet<[^>]+>|Stack<[^>]+>|Queue<[^>]+>|PriorityQueue<[^>]+>|Scanner|StringBuilder|Integer|Double|Boolean|Character|String|int\[\]\[\]|int\[\]|long\[\]|double\[\]|boolean\[\]|String\[\]|int|long|double|float|boolean|char)\s+(\w+)\b/g,
    'let $1',
  );

  // Handle multi-declarations like `let a = 1, b = 2;` already valid JS, and `let a, b;` valid JS
  // Replace .length() on strings/lists vs .length on arrays
  code = code
    .replace(/\.length\(\)/g, '.length')
    .replace(/\.size\(\)/g, '.__size()')
    .replace(/\.isEmpty\(\)/g, '.__isEmpty()')
    .replace(/\.equals\(/g, '.__equals(')
    .replace(/\.charAt\(([^)]+)\)/g, '[$1]')
    .replace(/\.toCharArray\(\)/g, '.split("")')
    .replace(/\.substring\(/g, '.slice(')
    .replace(/\.containsKey\(/g, '.__containsKey(')
    .replace(/\.getOrDefault\(/g, '.__getOrDefault(')
    .replace(/\.putIfAbsent\(/g, '.__putIfAbsent(')
    .replace(/\.offer\(/g, '.__offer(')
    .replace(/\.poll\(/g, '.__poll(')
    .replace(/\.peek\(/g, '.__peek(')
    .replace(/\.add\(/g, '.__add(')
    .replace(/\.get\(([^)]+)\)/g, '.__get($1)')
    .replace(/\.set\(([^,]+),([^)]+)\)/g, '.__set($1,$2)')
    .replace(/\.remove\(/g, '.__remove(')
    .replace(/\.contains\(/g, '.__contains(')
    .replace(/\.append\(/g, '.__append(')
    .replace(/\.toString\(\)/g, '.toString()')
    .replace(/Integer\.MAX_VALUE/g, '2147483647')
    .replace(/Integer\.MIN_VALUE/g, '-2147483648')
    .replace(/System\.out\.println/g, '__println')
    .replace(/System\.out\.print/g, '__print')
    .replace(/Arrays\.sort/g, '__arraysSort')
    .replace(/Arrays\.fill/g, '__arraysFill')
    .replace(/Arrays\.toString/g, '__arraysToString')
    .replace(/Collections\.sort/g, '__collectionsSort')
    .replace(/Collections\.reverse/g, '__collectionsReverse')
    .replace(/Collections\.swap/g, '__collectionsSwap')
    .replace(/Collections\.reverseOrder\(\)/g, '(a, b) => b - a');

  // Inject loop iteration guard inside while/for loops so infinite loops terminate cleanly
  code = code.replace(
    /(for\s*\([^)]*\)\s*\{|while\s*\([^)]*\)\s*\{)/g,
    '$1 __tick();',
  );

  return code;
}

export function runJavaSubset(javaCode: string, stdin: string): JavaRunResult {
  const start = performance.now();
  const output: string[] = [];
  let ticks = 0;

  const tick = () => {
    ticks++;
    if (ticks > 200000) {
      throw new Error('Time Limit Exceeded: Loop iteration limit (200,000 steps) reached.');
    }
  };

  try {
    // Augment Array prototype temporarily? No! Wrap helper methods on Map/Set/Array cleanly via runtime helpers?
    // Wait: arrays in JS don't have .__add or .__size unless we attach non-enumerable helpers or proxy them.
    // Using non-enumerable helper methods only during execution and cleaning up in `finally` is fast and safe.
    const jsBody = stripJavaTypesToJs(javaCode);

    const tokens = stdin.trim() ? stdin.trim().split(/\s+/) : [];
    const lines = stdin.split(/\r?\n/);

    class JScanner {
      private idx = 0;
      private lineIdx = 0;
      nextInt() {
        const v = Number(tokens[this.idx++]);
        if (Number.isNaN(v)) throw new Error('Scanner.nextInt(): No integer available in stdin.');
        return Math.trunc(v);
      }
      nextDouble() {
        const v = Number(tokens[this.idx++]);
        if (Number.isNaN(v)) throw new Error('Scanner.nextDouble(): No number available in stdin.');
        return v;
      }
      next() {
        return tokens[this.idx++] ?? '';
      }
      nextLine() {
        return lines[this.lineIdx++] ?? '';
      }
      hasNext() {
        return this.idx < tokens.length;
      }
      hasNextInt() {
        return this.idx < tokens.length && !Number.isNaN(Number(tokens[this.idx]));
      }
    }

    class JMap {
      private m = new Map<unknown, unknown>();
      put(k: unknown, v: unknown) {
        this.m.set(k, v);
      }
      __get(k: unknown) {
        return this.m.has(k) ? this.m.get(k) : null;
      }
      __getOrDefault(k: unknown, def: unknown) {
        return this.m.has(k) ? this.m.get(k) : def;
      }
      __putIfAbsent(k: unknown, v: unknown) {
        if (!this.m.has(k)) this.m.set(k, v);
      }
      __containsKey(k: unknown) {
        return this.m.has(k);
      }
      __remove(k: unknown) {
        return this.m.delete(k);
      }
      __size() {
        return this.m.size;
      }
      __isEmpty() {
        return this.m.size === 0;
      }
      keySet() {
        return Array.from(this.m.keys());
      }
      values() {
        return Array.from(this.m.values());
      }
    }

    class JSet {
      private s = new Set<unknown>();
      __add(v: unknown) {
        const had = this.s.has(v);
        this.s.add(v);
        return !had;
      }
      __contains(v: unknown) {
        return this.s.has(v);
      }
      __remove(v: unknown) {
        return this.s.delete(v);
      }
      __size() {
        return this.s.size;
      }
      __isEmpty() {
        return this.s.size === 0;
      }
    }

    class JStack {
      private a: unknown[] = [];
      push(v: unknown) {
        this.a.push(v);
        return v;
      }
      pop() {
        if (this.a.length === 0) throw new Error('EmptyStackException');
        return this.a.pop();
      }
      __peek() {
        if (this.a.length === 0) throw new Error('EmptyStackException');
        return this.a[this.a.length - 1];
      }
      __isEmpty() {
        return this.a.length === 0;
      }
      __size() {
        return this.a.length;
      }
    }

    class JQueue {
      private a: unknown[] = [];
      __offer(v: unknown) {
        this.a.push(v);
        return true;
      }
      __add(v: unknown) {
        this.a.push(v);
        return true;
      }
      __poll() {
        return this.a.length ? this.a.shift() : null;
      }
      __peek() {
        return this.a.length ? this.a[0] : null;
      }
      __isEmpty() {
        return this.a.length === 0;
      }
      __size() {
        return this.a.length;
      }
    }

    class JPQ {
      private a: unknown[] = [];
      private cmp: (x: unknown, y: unknown) => number;
      constructor(cmp?: (x: unknown, y: unknown) => number) {
        this.cmp = cmp || ((x, y) => Number(x) - Number(y));
      }
      __offer(v: unknown) {
        this.a.push(v);
        this.a.sort(this.cmp);
        return true;
      }
      __add(v: unknown) {
        return this.__offer(v);
      }
      __poll() {
        return this.a.shift() ?? null;
      }
      __peek() {
        return this.a[0] ?? null;
      }
      __isEmpty() {
        return this.a.length === 0;
      }
      __size() {
        return this.a.length;
      }
    }

    class JSB {
      private s: string;
      constructor(init = '') {
        this.s = String(init ?? '');
      }
      __append(v: unknown) {
        this.s += String(v);
        return this;
      }
      reverse() {
        this.s = this.s.split('').reverse().join('');
        return this;
      }
      toString() {
        return this.s;
      }
    }

    // Attach temporary non-enumerable Array & String helper methods for Java API compatibility
    const proto = Array.prototype as unknown as Record<string, unknown>;
    const strProto = String.prototype as unknown as Record<string, unknown>;
    const patchedKeys = ['__add', '__get', '__set', '__remove', '__size', '__isEmpty', '__contains'];
    Object.defineProperties(Array.prototype, {
      __add: { value: function (this: unknown[], v: unknown) { this.push(v); return true; }, configurable: true },
      __get: { value: function (this: unknown[], i: number) { return this[i]; }, configurable: true },
      __set: { value: function (this: unknown[], i: number, v: unknown) { const prev = this[i]; this[i] = v; return prev; }, configurable: true },
      __remove: { value: function (this: unknown[], i: number) { return this.splice(i, 1)[0]; }, configurable: true },
      __size: { value: function (this: unknown[]) { return this.length; }, configurable: true },
      __isEmpty: { value: function (this: unknown[]) { return this.length === 0; }, configurable: true },
      __contains: { value: function (this: unknown[], v: unknown) { return this.includes(v); }, configurable: true },
    });
    Object.defineProperty(String.prototype, '__equals', {
      value: function (this: string, other: unknown) { return String(this) === String(other); },
      configurable: true,
    });

    try {
      const wrapped = `
        "use strict";
        ${jsBody}
        if (typeof main === "function") {
          main([]);
        } else {
          throw new Error("Define a 'public static void main(String[] args)' method.");
        }
      `;

      const runner = new Function(
        '__stdin',
        '__tick',
        '__println',
        '__print',
        '__make2D',
        '__arraysSort',
        '__arraysFill',
        '__arraysToString',
        '__collectionsSort',
        '__collectionsReverse',
        '__collectionsSwap',
        '__JScanner',
        '__JMap',
        '__JSet',
        '__JStack',
        '__JQueue',
        '__JPQ',
        '__JSB',
        wrapped,
      );

      const formatVal = (v: unknown) => {
        if (Array.isArray(v)) return `[${v.join(', ')}]`;
        return v === undefined ? '' : String(v);
      };

      runner(
        stdin,
        tick,
        (...args: unknown[]) => output.push(`${args.map(formatVal).join(' ')}\n`),
        (...args: unknown[]) => output.push(args.map(formatVal).join(' ')),
        (r: number, c: number) => Array.from({ length: r }, () => new Array(c).fill(0)),
        (arr: number[]) => arr.sort((a, b) => a - b),
        (arr: unknown[], val: unknown) => arr.fill(val),
        (arr: unknown[]) => `[${arr.join(', ')}]`,
        (arr: number[], cmp?: (a: number, b: number) => number) => arr.sort(cmp ?? ((a, b) => a - b)),
        (arr: unknown[]) => arr.reverse(),
        (arr: unknown[], i: number, j: number) => {
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        },
        JScanner,
        JMap,
        JSet,
        JStack,
        JQueue,
        JPQ,
        JSB,
      );

      return {
        ok: true,
        stdout: output.join('').slice(0, 32000),
        stderr: '',
        runtimeMs: Number((performance.now() - start).toFixed(2)),
      };
    } finally {
      for (const k of patchedKeys) {
        delete proto[k];
      }
      delete strProto.__equals;
    }
  } catch (err) {
    return {
      ok: false,
      stdout: output.join(''),
      stderr: err instanceof Error ? err.message : String(err),
      runtimeMs: Number((performance.now() - start).toFixed(2)),
    };
  }
}
