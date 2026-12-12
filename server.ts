import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { execFile } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const PYTHON_SANDBOX_SCRIPT = `
import ast, io, json, sys, time, traceback, types

ALLOWED_MODULES = {
    "sys", "math", "collections", "heapq", "bisect", "itertools",
    "functools", "typing", "re", "string", "random",
    "statistics", "copy", "dataclasses", "enum", "decimal", "fractions"
}
BLOCKED_CALLS = {"__import__", "open", "eval", "exec", "compile", "globals", "locals", "vars", "dir", "getattr", "setattr", "delattr", "breakpoint", "exit", "quit"}
BLOCKED_ATTRS = {"__subclasses__", "__bases__", "__mro__", "__globals__", "__code__", "__builtins__", "__class__", "__dict__", "__import__"}

class SafetyVisitor(ast.NodeVisitor):
    def visit_Import(self, node):
        for alias in node.names:
            root = alias.name.split(".")[0]
            if root not in ALLOWED_MODULES:
                raise PermissionError(f"Module '{alias.name}' is not allowed in the DSA sandbox.")
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        root = (node.module or "").split(".")[0]
        if root not in ALLOWED_MODULES:
            raise PermissionError(f"Module '{node.module}' is not allowed in the DSA sandbox.")
        self.generic_visit(node)

    def visit_Call(self, node):
        if isinstance(node.func, ast.Name) and node.func.id in BLOCKED_CALLS:
            raise PermissionError(f"Built-in '{node.func.id}()' is disabled in the sandbox.")
        self.generic_visit(node)

    def visit_Attribute(self, node):
        if node.attr in BLOCKED_ATTRS or (node.attr.startswith("__") and node.attr.endswith("__") and node.attr not in {"__init__", "__lt__", "__le__", "__gt__", "__ge__", "__eq__", "__repr__", "__str__", "__len__", "__iter__", "__next__"}):
            raise PermissionError(f"Dunder attribute '{node.attr}' is restricted in the sandbox.")
        self.generic_visit(node)

payload = json.loads(sys.stdin.read() or "{}")
code = payload.get("code", "")
stdin_text = payload.get("stdin", "")

stdout_buf = io.StringIO()
stderr_buf = io.StringIO()
stdin_buf = io.StringIO(stdin_text)
sys.stdin = stdin_buf
sys.stdout = stdout_buf
sys.stderr = stderr_buf
sys.setrecursionlimit(1500)

SAFE_SYS = types.SimpleNamespace(
    stdin=stdin_buf,
    stdout=stdout_buf,
    stderr=stderr_buf,
    maxsize=2**62,
    setrecursionlimit=lambda n: None,
)

def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
    root = name.split(".")[0]
    if root not in ALLOWED_MODULES:
        raise ImportError(f"Import of '{name}' is blocked.")
    if root == "sys":
        return SAFE_SYS
    return __import__(name, globals, locals, fromlist, level)

t0 = time.perf_counter()
ok = True
try:
    tree = ast.parse(code, filename="main.py", mode="exec")
    SafetyVisitor().visit(tree)
    compiled = compile(tree, filename="main.py", mode="exec")
    safe_builtins = {
        "__build_class__": __build_class__,
        "__import__": safe_import,
        "abs": abs, "all": all, "any": any, "bin": bin, "bool": bool,
        "chr": chr, "classmethod": classmethod, "dict": dict, "divmod": divmod,
        "enumerate": enumerate, "filter": filter, "float": float, "format": format,
        "frozenset": frozenset, "hex": hex, "input": input, "int": int,
        "isinstance": isinstance, "issubclass": issubclass, "iter": iter,
        "len": len, "list": list, "map": map, "max": max, "min": min,
        "next": next, "object": object, "oct": oct, "ord": ord, "pow": pow,
        "print": print, "property": property, "range": range, "repr": repr,
        "reversed": reversed, "round": round, "set": set, "slice": slice,
        "sorted": sorted, "staticmethod": staticmethod, "str": str,
        "sum": sum, "super": super, "tuple": tuple, "type": type, "zip": zip,
        "Exception": Exception, "ValueError": ValueError, "IndexError": IndexError,
        "KeyError": KeyError, "TypeError": TypeError, "ZeroDivisionError": ZeroDivisionError,
        "RecursionError": RecursionError, "RuntimeError": RuntimeError,
    }
    ns = {"__name__": "__main__", "__builtins__": safe_builtins}
    exec(compiled, ns, ns)
except Exception:
    ok = False
    traceback.print_exc(file=stderr_buf)

elapsed = round((time.perf_counter() - t0) * 1000, 2)
sys.stdout = sys.__stdout__
sys.stderr = sys.__stderr__
print(json.dumps({
    "ok": ok,
    "stdout": stdout_buf.getvalue()[:32000],
    "stderr": stderr_buf.getvalue()[:16000],
    "runtimeMs": elapsed,
}))
`;

function runPythonSandbox(
  code: string,
  stdin: string,
): Promise<{ ok: boolean; stdout: string; stderr: string; runtimeMs: number }> {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = execFile(
      'python3',
      ['-I', '-c', PYTHON_SANDBOX_SCRIPT],
      {
        env: {
          PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
          PYTHONDONTWRITEBYTECODE: '1',
          PYTHONIOENCODING: 'utf-8',
        },
        timeout: 2500,
        maxBuffer: 256 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) {
          const killed = (err as { killed?: boolean }).killed;
          resolve({
            ok: false,
            stdout: '',
            stderr: killed
              ? 'Time Limit Exceeded (2.5s). Check for infinite loops or deep recursion.'
              : stderr?.trim() || err.message || 'Python execution failed.',
            runtimeMs: Date.now() - start,
          });
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          resolve({
            ok: Boolean(parsed.ok),
            stdout: String(parsed.stdout ?? ''),
            stderr: String(parsed.stderr ?? ''),
            runtimeMs: Number(parsed.runtimeMs) || Date.now() - start,
          });
        } catch {
          resolve({
            ok: false,
            stdout,
            stderr: stderr || 'Malformed sandbox output.',
            runtimeMs: Date.now() - start,
          });
        }
      },
    );

    child.stdin?.write(JSON.stringify({ code, stdin }));
    child.stdin?.end();
  });
}

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const status = (err as { status?: number })?.status;
      const isTransient =
        status === 429 ||
        (status !== undefined && status >= 500) ||
        /RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED/i.test(msg);

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'AI rate limit reached. Please wait a few seconds and try again.',
    };
  }
  if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      message: 'Gemini API key is missing or invalid. Check Settings > Secrets.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'The requested Gemini model is unavailable. Please verify model configuration.',
    };
  }
  return {
    status: 500,
    code: 'AI_ERROR',
    message: 'Unable to generate AI explanation right now. Please try again.',
  };
}

function getToneDirective(languageMode: unknown): string {
  return languageMode === 'hinglish'
    ? 'Respond in natural, friendly Hinglish (everyday conversational Hindi written in English/Roman letters mixed with crisp CS terms like pointer, array, complexity, loop).'
    : 'Respond in clear, simple, beginner-friendly English.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(createGeminiClient()) });
  });

  app.post('/api/playground/run', async (req: Request, res: Response) => {
    const { language, code, stdin } = req.body ?? {};
    if (language !== 'python') {
      res.status(400).json({ ok: false, stderr: 'Server execution is for Python; Java runs in browser.' });
      return;
    }
    if (typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ ok: false, stderr: 'Code cannot be empty.' });
      return;
    }
    if (code.length > 20000) {
      res.status(400).json({ ok: false, stderr: 'Code exceeds 20,000 character limit.' });
      return;
    }
    const safeStdin = typeof stdin === 'string' ? stdin.slice(0, 8000) : '';
    const result = await runPythonSandbox(code, safeStdin);
    res.json(result);
  });

  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { mode, moduleName, operationName, stepDescription, stateSummary, complexity, languageMode } =
      req.body ?? {};
    if (!moduleName || !operationName) {
      res.status(400).json({ error: 'moduleName and operationName are required.', code: 'BAD_REQUEST' });
      return;
    }

    const safeMode = mode === 'complexity' ? 'complexity' : 'step';
    const langInstruction = getToneDirective(languageMode);

    const prompt =
      safeMode === 'complexity'
        ? `${langInstruction}
Topic: ${moduleName} — ${operationName}
Known Complexity: ${JSON.stringify(complexity ?? {})}
Current Data State: ${stateSummary ?? 'Standard input'}

Explain concisely (max 150 words):
1. Why the time complexity is what it is (best/average/worst case intuition).
2. Why the space complexity is what it is (in-place vs extra memory).
3. One practical interview tip on when to choose or avoid this approach.`
        : `${langInstruction}
Topic: ${moduleName} — ${operationName}
Current Step: ${stepDescription ?? 'Initial state'}
Current Data State: ${stateSummary ?? 'N/A'}

Explain in 2–4 short sentences (max 120 words) what is happening in this exact step, why it happens, and what comes next.`;

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an encouraging, crystal-clear DSA instructor. Use concrete values from the provided state and avoid unnecessary markdown clutter.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      res.json({
        explanation: response.text ?? 'No explanation returned.',
        mode: safeMode,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const {
      action,
      languageMode,
      codeLanguage,
      moduleName,
      operationName,
      stepDescription,
      stateSummary,
      complexity,
      code,
    } = req.body ?? {};

    if (!moduleName && !code) {
      res.status(400).json({ error: 'moduleName or code is required.', code: 'BAD_REQUEST' });
      return;
    }

    const langDirective = getToneDirective(languageMode);
    const topicLabel = `${moduleName || 'DSA'} — ${operationName || 'Algorithm'}`;
    const safeCode = typeof code === 'string' ? code.slice(0, 6000) : '';

    let taskPrompt = '';
    switch (action) {
      case 'complexity':
        taskPrompt = `Analyze Time & Space Complexity for ${topicLabel}.
Known Complexity: ${JSON.stringify(complexity ?? {})}
Code:\n${safeCode}
Explain best/average/worst time, auxiliary space, and one practical optimization tip (max 160 words).`;
        break;
      case 'explain-algorithm':
        taskPrompt = `Teach the complete core idea of ${topicLabel}.
Explain: (1) Intuition / real-world analogy, (2) Key invariant or steps, (3) Edge cases to watch out for in interviews (max 180 words).`;
        break;
      case 'line-by-line':
        taskPrompt = `Walk through this ${codeLanguage || ''} code for ${topicLabel} line by line (1 line = 1 short crystal-clear note):\n${safeCode}`;
        break;
      case 'hint':
        taskPrompt = `Give 3 progressive hints (without spoiling the entire code) to help a student implement or debug ${topicLabel}.
Context state: ${stateSummary || 'General problem'}
Code (if any):\n${safeCode}`;
        break;
      case 'debug':
        taskPrompt = `Review this ${codeLanguage || ''} code for ${topicLabel} and identify any logic bugs, off-by-one errors, infinite loop risks, missing base cases, or edge-case failures. If the code looks correct, point out common pitfalls students make with this algorithm.\nCode:\n${safeCode}`;
        break;
      case 'step':
      default:
        taskPrompt = `Explain this exact visualization step for ${topicLabel}:
Step: ${stepDescription || 'Initial state'}
Memory State: ${stateSummary || 'N/A'}
Explain in 2–4 crisp sentences what changed and why.`;
        break;
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `${langDirective}\n\n${taskPrompt}`,
          config: {
            systemInstruction:
              'You are a top coding-interview and DSA mentor. Be accurate, practical, and concise. Respect the requested English or Hinglish language mode strictly.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      res.json({
        explanation: response.text ?? 'No response returned.',
        action: action || 'step',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/practice', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { moduleName, operationName, difficulty, languageMode } = req.body ?? {};
    if (!moduleName) {
      res.status(400).json({ error: 'moduleName is required.', code: 'BAD_REQUEST' });
      return;
    }

    const level = typeof difficulty === 'string' ? difficulty : 'Intermediate';
    const langHint =
      languageMode === 'hinglish'
        ? 'Write explanations in friendly Hinglish (Hindi + English technical terms).'
        : 'Write questions and explanations in clear English.';

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Generate 3 multiple-choice practice questions for a student learning ${moduleName} (focusing on ${operationName || moduleName}) at ${level} difficulty. Include conceptual, trace/dry-run, and complexity questions. ${langHint}`,
          config: {
            systemInstruction:
              'Create accurate computer science multiple-choice questions with 4 distinct options, the 0-based index of the correct option, and a brief clear explanation.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING, description: 'The question text.' },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Exactly 4 answer choices.',
                  },
                  correctIndex: {
                    type: Type.INTEGER,
                    description: '0-based index (0 to 3) of the correct option.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'Short explanation of why the correct option is right.',
                  },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
        }),
      );

      const raw = (response.text ?? '[]').trim();
      const questions = JSON.parse(raw);
      res.json({ questions });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DSA Visualizer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
