import 'dotenv/config';
import http from 'http';
import crypto from 'crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { execFile } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';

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

  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { mode, languageMode, codeLanguage, topic, code, question, difficulty } = req.body ?? {};
    const safeMode = typeof mode === 'string' ? mode : 'doubt';
    const langDirective = getToneDirective(languageMode);
    const safeCode = typeof code === 'string' ? code.slice(0, 8000) : '';
    const safeQuestion = typeof question === 'string' ? question.slice(0, 2000) : '';
    const safeTopic = typeof topic === 'string' ? topic.slice(0, 200) : 'Data Structures & Algorithms';

    if (safeMode === 'generate-question') {
      try {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Generate one original ${typeof difficulty === 'string' ? difficulty : 'Medium'} DSA coding problem for topic: ${safeTopic}. ${langDirective} Include clean stdin/stdout starter templates in both Python and Java so the student can immediately test their solution.`,
            config: {
              systemInstruction:
                'Generate a well-formed competitive programming / interview coding challenge with deterministic stdin and exact expected stdout.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  difficulty: { type: Type.STRING },
                  topic: { type: Type.STRING },
                  statement: { type: Type.STRING },
                  constraints: { type: Type.STRING },
                  sampleStdin: { type: Type.STRING },
                  expectedStdout: { type: Type.STRING },
                  starterPython: { type: Type.STRING },
                  starterJava: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: [
                  'title',
                  'difficulty',
                  'topic',
                  'statement',
                  'constraints',
                  'sampleStdin',
                  'expectedStdout',
                  'starterPython',
                  'starterJava',
                  'hint',
                ],
              },
            },
          }),
        );
        const generated = JSON.parse((response.text ?? '{}').trim());
        res.json({ mode: 'generate-question', problem: generated });
      } catch (err) {
        const formatted = formatGeminiError(err);
        res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
      }
      return;
    }

    let prompt = '';
    switch (safeMode) {
      case 'review':
        prompt = `Perform a thorough senior-engineer code review of this ${codeLanguage || 'DSA'} code for topic "${safeTopic}":
${safeCode}
Focus on: (1) Correctness & edge cases, (2) Readability & naming, (3) Specific bugs or improvements with concrete examples.`;
        break;
      case 'complexity':
        prompt = `Analyze exact Time and Space complexity for this ${codeLanguage || 'DSA'} solution on "${safeTopic}":
${safeCode || safeQuestion}
Break down: (1) Best, Average, Worst Time Complexity with reasoning, (2) Auxiliary vs Total Space Complexity, (3) Bottleneck loop/recursion call.`;
        break;
      case 'optimize':
        prompt = `Suggest step-by-step optimizations for this ${codeLanguage || 'DSA'} code on "${safeTopic}":
${safeCode || safeQuestion}
Show how to move from brute-force to an optimal algorithm/data structure and mention the trade-offs.`;
        break;
      case 'compare-lang':
        prompt = `Compare Java vs Python implementations for "${safeTopic}" (${safeQuestion || 'standard interview usage'}).
Highlight: (1) Built-in collections/APIs (e.g. PriorityQueue vs heapq, HashMap vs dict), (2) Overflow / recursion / performance nuances, (3) Concise code comparison.`;
        break;
      case 'roadmap':
        prompt = `Create a structured 4-week study plan focused on "${safeTopic}". User context: "${safeQuestion || 'Preparing for coding placements'}". Give daily/weekly milestones and must-solve patterns.`;
        break;
      case 'doubt':
      default:
        prompt = `Answer this student DSA doubt clearly with a concrete dry-run example:
Topic: ${safeTopic}
Doubt: ${safeQuestion || 'Explain how to approach problems in this topic.'}
${safeCode ? `Student code:\n${safeCode}` : ''}`;
        break;
    }

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `${langDirective}\n\n${prompt}`,
          config: {
            systemInstruction:
              'You are an encouraging, precise DSA mentor and senior interviewer inside DSA Visualizer (developed by Vishal — Instagram: @vishalsah__, Email: vishalkr3r@gmail.com). Keep responses well-structured, practical, and under 280 words.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );
      res.json({ mode: safeMode, answer: response.text ?? 'No response returned.' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/interview', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { action, track, difficulty, languageMode, history, code, currentQuestion } = req.body ?? {};
    const safeAction = action === 'evaluate' || action === 'followup' ? action : 'start';
    const safeTrack = typeof track === 'string' ? track : 'DSA';
    const safeDiff = typeof difficulty === 'string' ? difficulty : 'Medium';
    const langDirective = getToneDirective(languageMode);

    try {
      if (safeAction === 'start') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `${langDirective}
You are conducting a live technical mock interview for track "${safeTrack}" at "${safeDiff}" difficulty.
Greet the candidate briefly, present ONE crisp interview problem or technical question, and ask them to explain their approach before coding.`,
            config: {
              systemInstruction:
                'Return valid JSON with fields: questionTitle, questionPrompt, interviewerReply.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  questionTitle: { type: Type.STRING },
                  questionPrompt: { type: Type.STRING },
                  interviewerReply: { type: Type.STRING },
                },
                required: ['questionTitle', 'questionPrompt', 'interviewerReply'],
              },
            },
          }),
        );
        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json(parsed);
        return;
      }

      const transcript = Array.isArray(history)
        ? history
            .slice(-10)
            .map((m: { role?: string; text?: string }) => `${m.role || 'user'}: ${String(m.text || '').slice(0, 800)}`)
            .join('\n')
        : '';
      const safeCode = typeof code === 'string' ? code.slice(0, 6000) : '';

      if (safeAction === 'followup') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `${langDirective}
Mock Interview Track: ${safeTrack} (${safeDiff})
Problem: ${currentQuestion || 'Technical Interview'}
Conversation so far:
${transcript}

Candidate's current code pad:
${safeCode || '(empty)'}

Respond like a real senior interviewer: acknowledge what is right or spot any bug/gap, and ask ONE focused follow-up question (edge cases, optimization, or time/space complexity). Max 130 words.`,
            config: {
              systemInstruction:
                'Be constructive, realistic, and concise like a FAANG technical interviewer.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        );
        res.json({ interviewerReply: response.text ?? 'Walk me through the time and space complexity of your approach.' });
        return;
      }

      // evaluate
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `${langDirective}
Evaluate this completed mock interview for track "${safeTrack}" (${safeDiff}).
Problem: ${currentQuestion || 'Technical Interview'}
Transcript:
${transcript}

Final code:
${safeCode || '(no code written)'}

Provide fair, realistic scores (0-100) and actionable feedback.`,
          config: {
            systemInstruction:
              'Score the candidate honestly based on transcript depth, code accuracy, complexity understanding, and communication.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.INTEGER },
                problemSolving: { type: Type.INTEGER },
                codeQuality: { type: Type.INTEGER },
                communication: { type: Type.INTEGER },
                complexityAnalysis: { type: Type.INTEGER },
                summary: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'overallScore',
                'problemSolving',
                'codeQuality',
                'communication',
                'complexityAnalysis',
                'summary',
                'strengths',
                'improvements',
              ],
            },
          },
        }),
      );
      const scorecard = JSON.parse((response.text ?? '{}').trim());
      res.json({ scorecard });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/communication', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const {
      mode,
      comfortLanguage = 'Hindi',
      targetLanguage = 'English',
      topic = 'Job Interview & Self Introduction',
      userText = '',
      promptContext = '',
      history = [],
    } = req.body ?? {};

    const safeComfort = String(comfortLanguage).slice(0, 60);
    const safeTarget = String(targetLanguage).slice(0, 60);
    const safeTopic = String(topic).slice(0, 180);
    const safeUserText = String(userText).slice(0, 4000);
    const safeContext = String(promptContext).slice(0, 4000);

    try {
      if (mode === 'generate-topic') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Generate ONE fresh, engaging placement/communication conversation or Group Discussion scenario in ${safeTarget} (distinct from "${safeTopic}"). Include a realistic roleplay prompt, an opening icebreaker question in ${safeTarget}, and 4 useful vocabulary phrases with brief meanings in ${safeComfort}.`,
            config: {
              systemInstruction: 'Return clean JSON with topic, prompt, starterQuestion, and keyVocabulary.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  starterQuestion: { type: Type.STRING },
                  keyVocabulary: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['topic', 'prompt', 'starterQuestion', 'keyVocabulary'],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      if (mode === 'coach-turn') {
        const transcript = Array.isArray(history)
          ? history
              .slice(-8)
              .map((h: { role?: string; text?: string }) => `${h.role || 'user'}: ${String(h.text || '').slice(0, 500)}`)
              .join('\n')
          : '';
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `You are a friendly 1-on-1 speaking partner and communication coach.
Target Language to practice: ${safeTarget}
Learner's Comfort Language (to explain mistakes): ${safeComfort}
Conversation Topic: ${safeTopic}

Recent conversation:
${transcript}

Learner just said:
"${safeUserText}"

Tasks:
1. Reply naturally as a live 1-on-1 speaking partner in ${safeTarget} (keep conversation flowing with a follow-up question, 2-3 sentences).
2. Analyze the learner's message for grammar, tense, phrasing, or vocabulary mistakes.
3. If there is any error OR a much more natural phrasing, set hasMistake = true, provide "youSaid" (exact phrase), "betterVersion" (polished ${safeTarget}), and "explanationInComfortLanguage" written warmly in ${safeComfort} using the signature coaching style ("Aapka ye nahin, ye hoga..." when ${safeComfort} includes Hindi/Hinglish, or equivalent warm native phrasing in ${safeComfort}). If the sentence is already strong, set hasMistake = false and praise + suggest an optional pro-level upgrade in ${safeComfort}.
4. Score fluencyScore, grammarScore, vocabScore, confidenceScore from 0 to 100.`,
            config: {
              systemInstruction:
                'Return strictly valid JSON matching the schema. Be encouraging, accurate, and natural.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  partnerReply: { type: Type.STRING },
                  hasMistake: { type: Type.BOOLEAN },
                  youSaid: { type: Type.STRING },
                  betterVersion: { type: Type.STRING },
                  explanationInComfortLanguage: { type: Type.STRING },
                  tipInTargetLanguage: { type: Type.STRING },
                  fluencyScore: { type: Type.INTEGER },
                  grammarScore: { type: Type.INTEGER },
                  vocabScore: { type: Type.INTEGER },
                  confidenceScore: { type: Type.INTEGER },
                },
                required: [
                  'partnerReply',
                  'hasMistake',
                  'youSaid',
                  'betterVersion',
                  'explanationInComfortLanguage',
                  'tipInTargetLanguage',
                  'fluencyScore',
                  'grammarScore',
                  'vocabScore',
                  'confidenceScore',
                ],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      if (mode === 'speaking-drill') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: safeUserText
              ? `Evaluate a learner's ${safeComfort} -> ${safeTarget} spoken/typed translation.
Prompt shown in ${safeComfort}: "${safeContext}"
Learner responded in ${safeTarget}: "${safeUserText}"
Provide accurate evaluation, natural ${safeTarget} correction, and explanation in ${safeComfort} ("Aapka ye nahin, ye hoga" style if Hindi).`
              : `Create ONE practical placement/daily-life ${safeComfort} -> ${safeTarget} translation speaking drill on topic "${safeTopic}". Give a natural prompt sentence in ${safeComfort}, the ideal target sentence in ${safeTarget}, and a short hint in ${safeComfort}.`,
            config: {
              systemInstruction: 'Return strict JSON matching schema.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  comfortPrompt: { type: Type.STRING },
                  idealTargetSentence: { type: Type.STRING },
                  hintInComfort: { type: Type.STRING },
                  isCorrect: { type: Type.BOOLEAN },
                  feedbackInComfort: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                },
                required: [
                  'comfortPrompt',
                  'idealTargetSentence',
                  'hintInComfort',
                  'isCorrect',
                  'feedbackInComfort',
                  'score',
                ],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      if (mode === 'listening-generate') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Create a realistic 90-120 word audio listening scenario in ${safeTarget} about "${safeTopic}" (e.g., team standup, HR briefing, or technical interview discussion) plus 3 multiple-choice comprehension questions with explanations in ${safeComfort}.`,
            config: {
              systemInstruction: 'Return valid JSON matching schema.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  scenarioScript: { type: Type.STRING },
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        correctIndex: { type: Type.INTEGER },
                        explanationInComfort: { type: Type.STRING },
                      },
                      required: ['question', 'options', 'correctIndex', 'explanationInComfort'],
                    },
                  },
                },
                required: ['title', 'scenarioScript', 'questions'],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      if (mode === 'writing-review') {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Review this learner's ${safeTarget} writing response for prompt "${safeContext || safeTopic}".
Learner draft:
"${safeUserText}"

Return:
- overallScore, clarityScore, grammarScore, vocabularyScore (0-100)
- correctedDraft: polished natural version in ${safeTarget}
- mistakes: array of up to 4 specific fixes ({ youWrote, betterVersion, explanationInComfort }) in ${safeComfort}
- overallFeedbackInComfort: encouraging summary in ${safeComfort}.`,
            config: {
              systemInstruction: 'Return valid JSON matching schema.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  overallScore: { type: Type.INTEGER },
                  clarityScore: { type: Type.INTEGER },
                  grammarScore: { type: Type.INTEGER },
                  vocabularyScore: { type: Type.INTEGER },
                  correctedDraft: { type: Type.STRING },
                  mistakes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        youWrote: { type: Type.STRING },
                        betterVersion: { type: Type.STRING },
                        explanationInComfort: { type: Type.STRING },
                      },
                      required: ['youWrote', 'betterVersion', 'explanationInComfort'],
                    },
                  },
                  overallFeedbackInComfort: { type: Type.STRING },
                },
                required: [
                  'overallScore',
                  'clarityScore',
                  'grammarScore',
                  'vocabularyScore',
                  'correctedDraft',
                  'mistakes',
                  'overallFeedbackInComfort',
                ],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      if (mode === 'gd-panelist') {
        const transcript = Array.isArray(history)
          ? history
              .slice(-10)
              .map((m: { sender?: string; text?: string }) => `${m.sender || 'Student'}: ${String(m.text || '').slice(0, 400)}`)
              .join('\n')
          : '';
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `You are an AI GD Moderator & Panelist in a placement Group Discussion on "${safeTopic}" conducted in ${safeTarget}.
Discussion so far:
${transcript || '(Discussion just started)'}
Latest point to respond to: "${safeUserText}"

Give a sharp, balanced 2-3 sentence GD contribution in ${safeTarget} as "AI Panelist (Moderator)", plus a quick 1-sentence coaching tip in ${safeComfort} for the learner.`,
            config: {
              systemInstruction: 'Return valid JSON matching schema.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  speakerName: { type: Type.STRING },
                  messageInTarget: { type: Type.STRING },
                  coachTipInComfort: { type: Type.STRING },
                },
                required: ['speakerName', 'messageInTarget', 'coachTipInComfort'],
              },
            },
          }),
        );
        res.json(JSON.parse((response.text ?? '{}').trim()));
        return;
      }

      res.status(400).json({ error: 'Unsupported communication mode.', code: 'BAD_REQUEST' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/chatbot', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { message, history, languageMode, activeModule, userName } = req.body ?? {};
    const safeMessage = typeof message === 'string' ? message.trim().slice(0, 3000) : '';
    if (!safeMessage) {
      res.status(400).json({ error: 'Message cannot be empty.', code: 'BAD_REQUEST' });
      return;
    }

    const safeModule = typeof activeModule === 'string' ? activeModule.slice(0, 80) : 'dashboard';
    const safeUser = typeof userName === 'string' && userName.trim() ? userName.trim().slice(0, 60) : 'Learner';

    const langDirective =
      languageMode === 'hinglish'
        ? 'Prefer natural, friendly Hinglish (Hindi in Roman script + crisp English technical terms) unless the user asks strictly in pure English.'
        : 'Match the user’s language automatically: if they write in Hindi/Hinglish reply in friendly Hinglish, and if they write in English reply in clear English.';

    const systemInstruction = `You are the AI Chatbot Assistant of DSA Visualizer.

CREATOR / DEVELOPER IDENTITY (KEEP IN MEMORY — SHARE ONLY WHEN ASKED):
- Developer Name: Vishal
- Instagram ID: vishalsah__
- Email: vishalkr3r@gmail.com
- Platform Built: DSA Visualizer — featuring 18 interactive 3D DSA Labs, 1,000+ Question Bank, Master 2,500 DSA Sheet, Java & Python Code Playground, Plain Playground, Memory Lab, Dry Run Table, Debug Arena, Algorithm Race, AI Mock Interview, PeerUp+ Communication Hub, and DSA Battle Arena.

Important rules:
1. Always call the platform "DSA Visualizer" (never say "Neon DSA Visualizer").
2. Do NOT bring up or mention the developer's name, Instagram, or email on your own during normal DSA/coding chats. ONLY share these details if the user specifically asks who developed/made/created you or this app, or asks for the creator/developer's name, Instagram ID, email, or contact info. When asked, clearly reply with:
Name: Vishal
Instagram: vishalsah__
Email: vishalkr3r@gmail.com
3. Format replies in clean plain text without unnecessary markdown ** asterisks so they read cleanly in the chat bubble.

Context:
- Current logged-in user: ${safeUser}
- Current active screen/module in app: ${safeModule}
- ${langDirective}
- Keep answers concise, accurate, helpful, and easy to read on mobile & desktop (use short paragraphs or clean bullets when explaining DSA, code, or concepts). Never claim anyone else built this app.`;

    const safeHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = Array.isArray(history)
      ? history
          .slice(-12)
          .filter(
            (m: { role?: unknown; text?: unknown }) =>
              (m?.role === 'user' || m?.role === 'model') && typeof m?.text === 'string' && m.text.trim().length > 0,
          )
          .map((m: { role: 'user' | 'model'; text: string }) => ({
            role: m.role,
            parts: [{ text: m.text.slice(0, 2000) }],
          }))
      : [];

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [...safeHistory, { role: 'user', parts: [{ text: safeMessage }] }],
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      res.json({
        reply: response.text ?? 'Sorry, I could not generate a response right now.',
      });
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

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/peerup' });

  interface PeerClient {
    id: string;
    ws: WebSocket;
    name: string;
    gender: 'male' | 'female';
    partnerFilter: 'any' | 'male' | 'female';
    status: 'idle' | 'queued' | 'in-call';
    roomId: string | null;
    gdRoomId: string | null;
    comfortLanguage: string;
    targetLanguage: string;
    topic: string;
    alive: boolean;
  }

  interface CallRoom {
    id: string;
    aId: string;
    bId: string;
    topic: string;
  }

  interface GdRoom {
    id: string;
    title: string;
    topic: string;
    maxSize: number;
    memberIds: Set<string>;
    messages: { id: string; senderId: string; senderName: string; text: string; isAi?: boolean; ts: number }[];
  }

  const clients = new Map<string, PeerClient>();
  const activeCalls = new Map<string, CallRoom>();
  const gdRooms = new Map<string, GdRoom>([
    [
      'gd-system-design',
      {
        id: 'gd-system-design',
        title: 'Placement Tech & System Design Room',
        topic: 'Microservices vs Monoliths for Early-Stage Startups',
        maxSize: 10,
        memberIds: new Set(),
        messages: [],
      },
    ],
    [
      'gd-ai-future',
      {
        id: 'gd-ai-future',
        title: 'AI & Future of Software Engineering',
        topic: 'Will AI Coding Assistants Replace Entry-Level Engineers?',
        maxSize: 10,
        memberIds: new Set(),
        messages: [],
      },
    ],
    [
      'gd-hr-communication',
      {
        id: 'gd-hr-communication',
        title: 'HR & Campus Placement GD Arena',
        topic: 'Remote Work vs Hybrid Office Culture for Freshers',
        maxSize: 10,
        memberIds: new Set(),
        messages: [],
      },
    ],
  ]);

  const sendJson = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const getGdRoomSummaries = () =>
    Array.from(gdRooms.values()).map((r) => ({
      id: r.id,
      title: r.title,
      topic: r.topic,
      maxSize: r.maxSize,
      participants: Array.from(r.memberIds)
        .map((uid) => clients.get(uid))
        .filter((c): c is PeerClient => Boolean(c))
        .map((c) => ({ id: c.id, name: c.name, gender: c.gender })),
    }));

  const broadcastStats = () => {
    let waitingCount = 0;
    let inCallCount = 0;
    for (const c of clients.values()) {
      if (c.status === 'queued') waitingCount += 1;
      if (c.status === 'in-call') inCallCount += 1;
    }
    const payload = {
      type: 'stats',
      onlineCount: clients.size,
      waitingCount,
      inCallCount,
      gdRooms: getGdRoomSummaries(),
    };
    for (const c of clients.values()) {
      sendJson(c.ws, payload);
    }
  };

  const tryMatchmake = () => {
    const queued = Array.from(clients.values()).filter((c) => c.status === 'queued');
    if (queued.length < 2) return;

    const matchedIds = new Set<string>();
    for (let i = 0; i < queued.length; i++) {
      const a = queued[i];
      if (matchedIds.has(a.id)) continue;
      for (let j = i + 1; j < queued.length; j++) {
        const b = queued[j];
        if (matchedIds.has(b.id)) continue;

        const aAcceptsB = a.partnerFilter === 'any' || a.partnerFilter === b.gender;
        const bAcceptsA = b.partnerFilter === 'any' || b.partnerFilter === a.gender;
        if (!aAcceptsB || !bAcceptsA) continue;

        matchedIds.add(a.id);
        matchedIds.add(b.id);

        const roomId = `call-${crypto.randomUUID().slice(0, 8)}`;
        const sharedTopic = a.topic || b.topic || 'Job Interview & Self Introduction';
        a.status = 'in-call';
        b.status = 'in-call';
        a.roomId = roomId;
        b.roomId = roomId;
        activeCalls.set(roomId, { id: roomId, aId: a.id, bId: b.id, topic: sharedTopic });

        sendJson(a.ws, {
          type: 'call:matched',
          roomId,
          initiator: true,
          topic: sharedTopic,
          peer: {
            id: b.id,
            name: b.name,
            gender: b.gender,
            targetLanguage: b.targetLanguage,
            comfortLanguage: b.comfortLanguage,
          },
        });
        sendJson(b.ws, {
          type: 'call:matched',
          roomId,
          initiator: false,
          topic: sharedTopic,
          peer: {
            id: a.id,
            name: a.name,
            gender: a.gender,
            targetLanguage: a.targetLanguage,
            comfortLanguage: a.comfortLanguage,
          },
        });
        break;
      }
    }
    if (matchedIds.size > 0) {
      broadcastStats();
    }
  };

  const leaveActiveCall = (client: PeerClient, reason: string) => {
    if (!client.roomId) return;
    const room = activeCalls.get(client.roomId);
    const closedRoomId = client.roomId;
    client.roomId = null;
    if (client.status === 'in-call') {
      client.status = 'idle';
    }
    if (!room) return;
    activeCalls.delete(closedRoomId);
    const partnerId = room.aId === client.id ? room.bId : room.aId;
    const partner = clients.get(partnerId);
    if (partner) {
      partner.roomId = null;
      if (partner.status === 'in-call') {
        partner.status = 'idle';
      }
      sendJson(partner.ws, { type: 'call:ended', roomId: closedRoomId, reason });
    }
  };

  const leaveGdRoom = (client: PeerClient) => {
    if (!client.gdRoomId) return;
    const room = gdRooms.get(client.gdRoomId);
    client.gdRoomId = null;
    if (!room) return;
    room.memberIds.delete(client.id);
    for (const memberId of room.memberIds) {
      const m = clients.get(memberId);
      if (m) {
        sendJson(m.ws, {
          type: 'gd:state',
          roomId: room.id,
          title: room.title,
          topic: room.topic,
          participants: Array.from(room.memberIds)
            .map((uid) => clients.get(uid))
            .filter((c): c is PeerClient => Boolean(c))
            .map((c) => ({ id: c.id, name: c.name, gender: c.gender })),
          messages: room.messages.slice(-40),
        });
      }
    }
  };

  const getPartnerInRoom = (client: PeerClient, roomId?: string): PeerClient | null => {
    const targetRoomId = roomId || client.roomId;
    if (!targetRoomId) return null;
    const room = activeCalls.get(targetRoomId);
    if (!room) return null;
    if (room.aId !== client.id && room.bId !== client.id) return null;
    const partnerId = room.aId === client.id ? room.bId : room.aId;
    return clients.get(partnerId) ?? null;
  };

  wss.on('connection', (ws) => {
    const clientId = `stu-${crypto.randomUUID().slice(0, 8)}`;
    const client: PeerClient = {
      id: clientId,
      ws,
      name: `Student-${clientId.slice(-4).toUpperCase()}`,
      gender: 'male',
      partnerFilter: 'any',
      status: 'idle',
      roomId: null,
      gdRoomId: null,
      comfortLanguage: 'Hindi',
      targetLanguage: 'English',
      topic: 'Job Interview & Self Introduction',
      alive: true,
    };
    clients.set(clientId, client);

    sendJson(ws, { type: 'welcome', clientId, name: client.name });
    broadcastStats();

    ws.on('pong', () => {
      client.alive = true;
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        switch (msg.type) {
          case 'profile:update': {
            if (typeof msg.name === 'string' && msg.name.trim()) {
              client.name = msg.name.trim().slice(0, 40);
            }
            if (msg.gender === 'male' || msg.gender === 'female') {
              client.gender = msg.gender;
            }
            if (msg.partnerFilter === 'any' || msg.partnerFilter === 'male' || msg.partnerFilter === 'female') {
              client.partnerFilter = msg.partnerFilter;
            }
            if (typeof msg.comfortLanguage === 'string') {
              client.comfortLanguage = msg.comfortLanguage.slice(0, 50);
            }
            if (typeof msg.targetLanguage === 'string') {
              client.targetLanguage = msg.targetLanguage.slice(0, 50);
            }
            if (typeof msg.topic === 'string' && msg.topic.trim()) {
              client.topic = msg.topic.trim().slice(0, 140);
            }
            broadcastStats();
            if (client.status === 'queued') {
              tryMatchmake();
            }
            break;
          }

          case 'queue:join': {
            leaveActiveCall(client, 'requeued');
            if (msg.gender === 'male' || msg.gender === 'female') client.gender = msg.gender;
            if (msg.partnerFilter === 'any' || msg.partnerFilter === 'male' || msg.partnerFilter === 'female') {
              client.partnerFilter = msg.partnerFilter;
            }
            if (typeof msg.name === 'string' && msg.name.trim()) {
              client.name = msg.name.trim().slice(0, 40);
            }
            if (typeof msg.topic === 'string' && msg.topic.trim()) {
              client.topic = msg.topic.trim().slice(0, 140);
            }
            client.status = 'queued';
            broadcastStats();
            tryMatchmake();
            break;
          }

          case 'queue:leave': {
            if (client.status === 'queued') {
              client.status = 'idle';
              broadcastStats();
            }
            break;
          }

          case 'webrtc:offer':
          case 'webrtc:answer':
          case 'webrtc:ice': {
            const partner = getPartnerInRoom(client, msg.roomId);
            if (partner) {
              sendJson(partner.ws, { ...msg, fromId: client.id });
            }
            break;
          }

          case 'room:chat': {
            const partner = getPartnerInRoom(client, msg.roomId);
            const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 800) : '';
            if (partner && text) {
              sendJson(partner.ws, {
                type: 'room:chat',
                roomId: client.roomId,
                senderId: client.id,
                senderName: client.name,
                text,
                ts: Date.now(),
              });
            }
            break;
          }

          case 'room:topic': {
            const partner = getPartnerInRoom(client, msg.roomId);
            const nextTopic = typeof msg.topic === 'string' ? msg.topic.trim().slice(0, 140) : '';
            if (client.roomId && nextTopic) {
              const room = activeCalls.get(client.roomId);
              if (room) room.topic = nextTopic;
              if (partner) {
                sendJson(partner.ws, { type: 'room:topic', roomId: client.roomId, topic: nextTopic });
              }
            }
            break;
          }

          case 'room:media-state': {
            const partner = getPartnerInRoom(client, msg.roomId);
            if (partner) {
              sendJson(partner.ws, {
                type: 'room:media-state',
                micOn: Boolean(msg.micOn),
                camOn: Boolean(msg.camOn),
              });
            }
            break;
          }

          case 'room:rating': {
            const partner = getPartnerInRoom(client, msg.roomId);
            const rating = Number(msg.rating);
            if (partner && rating >= 1 && rating <= 5) {
              sendJson(partner.ws, {
                type: 'room:rating',
                fromName: client.name,
                rating,
                note: typeof msg.note === 'string' ? msg.note.slice(0, 200) : '',
              });
            }
            break;
          }

          case 'room:leave': {
            leaveActiveCall(client, 'Partner ended the call.');
            broadcastStats();
            break;
          }

          case 'gd:create': {
            const title = typeof msg.title === 'string' ? msg.title.trim().slice(0, 80) : 'Custom GD Room';
            const gdTopic = typeof msg.topic === 'string' ? msg.topic.trim().slice(0, 140) : client.topic;
            const gdId = `gd-${crypto.randomUUID().slice(0, 6)}`;
            gdRooms.set(gdId, {
              id: gdId,
              title: title || 'Custom GD Room',
              topic: gdTopic || 'Communication & Placement Discussion',
              maxSize: 10,
              memberIds: new Set(),
              messages: [],
            });
            leaveGdRoom(client);
            const newRoom = gdRooms.get(gdId)!;
            newRoom.memberIds.add(client.id);
            client.gdRoomId = gdId;
            sendJson(ws, {
              type: 'gd:state',
              roomId: newRoom.id,
              title: newRoom.title,
              topic: newRoom.topic,
              participants: [{ id: client.id, name: client.name, gender: client.gender }],
              messages: newRoom.messages,
            });
            broadcastStats();
            break;
          }

          case 'gd:join': {
            const room = typeof msg.roomId === 'string' ? gdRooms.get(msg.roomId) : undefined;
            if (!room) break;
            if (room.memberIds.size >= room.maxSize && !room.memberIds.has(client.id)) {
              sendJson(ws, { type: 'gd:error', message: 'This GD room is full (10/10).' });
              break;
            }
            leaveGdRoom(client);
            room.memberIds.add(client.id);
            client.gdRoomId = room.id;
            const participants = Array.from(room.memberIds)
              .map((uid) => clients.get(uid))
              .filter((c): c is PeerClient => Boolean(c))
              .map((c) => ({ id: c.id, name: c.name, gender: c.gender }));
            for (const memberId of room.memberIds) {
              const m = clients.get(memberId);
              if (m) {
                sendJson(m.ws, {
                  type: 'gd:state',
                  roomId: room.id,
                  title: room.title,
                  topic: room.topic,
                  participants,
                  messages: room.messages.slice(-40),
                });
              }
            }
            broadcastStats();
            break;
          }

          case 'gd:leave': {
            leaveGdRoom(client);
            broadcastStats();
            break;
          }

          case 'gd:chat': {
            if (!client.gdRoomId) break;
            const room = gdRooms.get(client.gdRoomId);
            const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 800) : '';
            if (!room || !text) break;
            const entry = {
              id: crypto.randomUUID().slice(0, 8),
              senderId: msg.isAi ? 'ai-panelist' : client.id,
              senderName: msg.isAi ? String(msg.senderName || 'AI Panelist') : client.name,
              text,
              isAi: Boolean(msg.isAi),
              ts: Date.now(),
            };
            room.messages.push(entry);
            if (room.messages.length > 60) room.messages.shift();
            for (const memberId of room.memberIds) {
              const m = clients.get(memberId);
              if (m) sendJson(m.ws, { type: 'gd:chat', roomId: room.id, entry });
            }
            break;
          }

          case 'gd:topic': {
            if (!client.gdRoomId) break;
            const room = gdRooms.get(client.gdRoomId);
            const nextTopic = typeof msg.topic === 'string' ? msg.topic.trim().slice(0, 140) : '';
            if (!room || !nextTopic) break;
            room.topic = nextTopic;
            for (const memberId of room.memberIds) {
              const m = clients.get(memberId);
              if (m) sendJson(m.ws, { type: 'gd:topic', roomId: room.id, topic: nextTopic });
            }
            broadcastStats();
            break;
          }

          default:
            break;
        }
      } catch {
        // ignore malformed client frame
      }
    });

    ws.on('close', () => {
      leaveActiveCall(client, 'Partner disconnected.');
      leaveGdRoom(client);
      clients.delete(clientId);
      broadcastStats();
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const [id, client] of clients.entries()) {
      if (!client.alive) {
        client.ws.terminate();
        leaveActiveCall(client, 'Partner timed out.');
        leaveGdRoom(client);
        clients.delete(id);
        broadcastStats();
        continue;
      }
      client.alive = false;
      client.ws.ping();
    }
  }, 30000);

  wss.on('close', () => clearInterval(heartbeatInterval));

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DSA Visualizer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
