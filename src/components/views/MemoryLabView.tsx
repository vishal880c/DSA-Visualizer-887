import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Layers,
  HardDrive,
} from 'lucide-react';
import type { AlgorithmStep, CodeLanguage } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';

type MemoryPresetId = 'references' | 'recursion' | 'mutation' | 'gc';

interface StackFrameView {
  id: string;
  fnName: string;
  returnAddr: string;
  locals: { name: string; value: string; pointsTo?: string }[];
  active?: boolean;
}

interface HeapObjectView {
  addr: string;
  type: string;
  value: string;
  refCount: number;
  status: 'live' | 'mutated' | 'unreachable' | 'freed';
}

interface MemoryStepState {
  frames: StackFrameView[];
  heap: HeapObjectView[];
  consoleOut: string[];
}

interface MemoryPresetConfig {
  id: MemoryPresetId;
  title: string;
  subtitle: string;
  javaCode: string[];
  pythonCode: string[];
  buildSteps: (param: number) => AlgorithmStep<MemoryStepState>[];
}

const MEMORY_PRESETS: MemoryPresetConfig[] = [
  {
    id: 'references',
    title: 'Java vs Python Object References',
    subtitle: 'See how two stack variables alias the same Heap array vs creating a separate copy.',
    javaCode: [
      'int[] a = new int[]{10, 20, 30};',
      'int[] b = a; // Alias reference',
      'b[1] = 99;   // Mutates shared heap array',
      'int[] c = a.clone(); // New heap object',
      'c[0] = 5;',
    ],
    pythonCode: [
      'a = [10, 20, 30]',
      'b = a          # Alias reference',
      'b[1] = 99      # Mutates shared list',
      'c = a.copy()   # New heap list',
      'c[0] = 5',
    ],
    buildSteps: (param) => [
      {
        id: 0,
        description: `Allocate array [${param}, 20, 30] on the Heap at 0x1040 and bind stack variable a -> 0x1040.`,
        activeLineJava: 1,
        activeLinePython: 1,
        tone: 'insert',
        stateSummary: 'a -> 0x1040',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [{ name: 'a', value: 'ref @ 0x1040', pointsTo: '0x1040' }],
            },
          ],
          heap: [{ addr: '0x1040', type: 'int[] / list', value: `[${param}, 20, 30]`, refCount: 1, status: 'live' }],
          consoleOut: [],
        },
      },
      {
        id: 1,
        description: 'Assign b = a: copies the memory address 0x1040, NOT the elements. Both point to 0x1040.',
        activeLineJava: 2,
        activeLinePython: 2,
        tone: 'active',
        stateSummary: 'a, b -> 0x1040 (refCount=2)',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'a', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'b', value: 'ref @ 0x1040', pointsTo: '0x1040' },
              ],
            },
          ],
          heap: [{ addr: '0x1040', type: 'int[] / list', value: `[${param}, 20, 30]`, refCount: 2, status: 'live' }],
          consoleOut: [],
        },
      },
      {
        id: 2,
        description: 'Write b[1] = 99: because a and b share 0x1040, a[1] also becomes 99!',
        activeLineJava: 3,
        activeLinePython: 3,
        tone: 'swap',
        stateSummary: `0x1040 mutated -> [${param}, 99, 30]`,
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'a', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'b', value: 'ref @ 0x1040', pointsTo: '0x1040' },
              ],
            },
          ],
          heap: [{ addr: '0x1040', type: 'int[] / list', value: `[${param}, 99, 30]`, refCount: 2, status: 'mutated' }],
          consoleOut: [`a[1] == ${99}, b[1] == ${99}`],
        },
      },
      {
        id: 3,
        description: 'Clone/copy into c: allocates a fresh Heap block at 0x2088 with copied elements.',
        activeLineJava: 4,
        activeLinePython: 4,
        tone: 'insert',
        stateSummary: 'c -> 0x2088 (isolated)',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'a', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'b', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'c', value: 'ref @ 0x2088', pointsTo: '0x2088' },
              ],
            },
          ],
          heap: [
            { addr: '0x1040', type: 'int[] / list', value: `[${param}, 99, 30]`, refCount: 2, status: 'live' },
            { addr: '0x2088', type: 'int[] / list', value: `[${param}, 99, 30]`, refCount: 1, status: 'live' },
          ],
          consoleOut: [`a[1] == 99, b[1] == 99`],
        },
      },
      {
        id: 4,
        description: 'Mutate c[0] = 5: only 0x2088 changes; 0x1040 (a & b) stays untouched.',
        activeLineJava: 5,
        activeLinePython: 5,
        tone: 'found',
        stateSummary: `a=[${param},99,30], c=[5,99,30]`,
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'a', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'b', value: 'ref @ 0x1040', pointsTo: '0x1040' },
                { name: 'c', value: 'ref @ 0x2088', pointsTo: '0x2088' },
              ],
            },
          ],
          heap: [
            { addr: '0x1040', type: 'int[] / list', value: `[${param}, 99, 30]`, refCount: 2, status: 'live' },
            { addr: '0x2088', type: 'int[] / list', value: '[5, 99, 30]', refCount: 1, status: 'mutated' },
          ],
          consoleOut: [`a = [${param}, 99, 30]`, 'c = [5, 99, 30]'],
        },
      },
    ],
  },
  {
    id: 'recursion',
    title: 'Recursion Call Stack (Factorial)',
    subtitle: 'Track stack frame creation, return addresses, and stack unwinding for factorial(n).',
    javaCode: [
      'static int fact(int n) {',
      '    if (n <= 1) return 1;',
      '    int sub = fact(n - 1);',
      '    return n * sub;',
      '}',
    ],
    pythonCode: [
      'def fact(n):',
      '    if n <= 1: return 1',
      '    sub = fact(n - 1)',
      '    return n * sub',
    ],
    buildSteps: (rawN) => {
      const n = Math.min(5, Math.max(2, rawN));
      const steps: AlgorithmStep<MemoryStepState>[] = [];
      let sid = 0;

      const frames: StackFrameView[] = [
        {
          id: 'main',
          fnName: 'main()',
          returnAddr: 'OS exit',
          locals: [{ name: 'target', value: String(n) }],
        },
      ];

      for (let k = n; k >= 1; k--) {
        const nextFrames = [
          ...frames.map((f) => ({ ...f, active: false })),
          {
            id: `f-${k}`,
            fnName: `fact(${k})`,
            returnAddr: k === n ? 'main:line 1' : `fact(${k + 1}):line 3`,
            active: true,
            locals: [{ name: 'n', value: String(k) }],
          },
        ];
        frames.push(nextFrames[nextFrames.length - 1]);
        steps.push({
          id: sid++,
          description:
            k === 1
              ? 'Push frame fact(1): reaches base case n <= 1 and returns 1.'
              : `Push stack frame fact(${k}): calls fact(${k - 1}) and pauses at line 3.`,
          activeLineJava: k === 1 ? 2 : 3,
          activeLinePython: k === 1 ? 2 : 3,
          tone: k === 1 ? 'found' : 'insert',
          stateSummary: `Stack depth = ${nextFrames.length}`,
          state: {
            frames: nextFrames.map((f) => ({ ...f, locals: [...f.locals] })),
            heap: [
              {
                addr: '0xSTACK',
                type: 'Call Stack Region',
                value: `${nextFrames.length} active frames (${nextFrames.length * 64}B)`,
                refCount: nextFrames.length,
                status: 'live',
              },
            ],
            consoleOut: [],
          },
        });
      }

      let acc = 1;
      for (let k = 2; k <= n; k++) {
        const prevVal = acc;
        acc = k * prevVal;
        frames.pop();
        const activeFrames = frames.map((f, idx) =>
          idx === frames.length - 1
            ? {
                ...f,
                active: true,
                locals: [
                  { name: 'n', value: String(k) },
                  { name: 'sub', value: String(prevVal) },
                  { name: 'result', value: `${k} * ${prevVal} = ${acc}` },
                ],
              }
            : { ...f, active: false },
        );
        steps.push({
          id: sid++,
          description: `Pop child frame and resume fact(${k}): sub = ${prevVal}, return ${k} * ${prevVal} = ${acc}.`,
          activeLineJava: 4,
          activeLinePython: 4,
          tone: k === n ? 'found' : 'active',
          stateSummary: `fact(${k}) -> ${acc}`,
          state: {
            frames: activeFrames,
            heap: [
              {
                addr: '0xSTACK',
                type: 'Call Stack Region',
                value: `${activeFrames.length} active frames`,
                refCount: activeFrames.length,
                status: 'mutated',
              },
            ],
            consoleOut: k === n ? [`fact(${n}) = ${acc}`] : [],
          },
        });
      }

      return steps;
    },
  },
  {
    id: 'mutation',
    title: 'Pass-by-Value vs Object Mutation',
    subtitle: 'Understand why primitives stay unchanged while object properties mutate across calls.',
    javaCode: [
      'void update(int x, Node box) {',
      '    x = 99;        // Local stack copy',
      '    box.val = 99;  // Heap field write',
      '}',
      '// main: int num = 10; update(num, box);',
    ],
    pythonCode: [
      'def update(x, box):',
      '    x = 99         # Rebinds local name x',
      '    box["val"] = 99 # Mutates heap dict',
      '# main: num = 10; update(num, box)',
      'print(num, box["val"])',
    ],
    buildSteps: (param) => [
      {
        id: 0,
        description: `main() holds primitive num = ${param} on stack and reference box -> 0x3010 on heap.`,
        activeLineJava: 5,
        activeLinePython: 4,
        tone: 'active',
        stateSummary: `num=${param}, box.val=${param}`,
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'num', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
          ],
          heap: [{ addr: '0x3010', type: 'Node / dict', value: `{ val: ${param} }`, refCount: 1, status: 'live' }],
          consoleOut: [],
        },
      },
      {
        id: 1,
        description: `Call update(num, box): stack receives copied primitive x=${param} and copied reference box -> 0x3010.`,
        activeLineJava: 1,
        activeLinePython: 1,
        tone: 'insert',
        stateSummary: 'Pushed update() frame',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              locals: [
                { name: 'num', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
            {
              id: 'upd',
              fnName: 'update()',
              returnAddr: 'main:line 5',
              active: true,
              locals: [
                { name: 'x', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
          ],
          heap: [{ addr: '0x3010', type: 'Node / dict', value: `{ val: ${param} }`, refCount: 2, status: 'live' }],
          consoleOut: [],
        },
      },
      {
        id: 2,
        description: `x = 99 only updates update()'s local stack slot. main.num remains ${param}.`,
        activeLineJava: 2,
        activeLinePython: 2,
        tone: 'compare',
        stateSummary: `update.x=99, main.num=${param}`,
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              locals: [
                { name: 'num', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
            {
              id: 'upd',
              fnName: 'update()',
              returnAddr: 'main:line 5',
              active: true,
              locals: [
                { name: 'x', value: '99 (local)' },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
          ],
          heap: [{ addr: '0x3010', type: 'Node / dict', value: `{ val: ${param} }`, refCount: 2, status: 'live' }],
          consoleOut: [],
        },
      },
      {
        id: 3,
        description: 'box.val = 99 follows pointer 0x3010 into the Heap and mutates the shared object.',
        activeLineJava: 3,
        activeLinePython: 3,
        tone: 'swap',
        stateSummary: '0x3010.val -> 99',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              locals: [
                { name: 'num', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
            {
              id: 'upd',
              fnName: 'update()',
              returnAddr: 'main:line 5',
              active: true,
              locals: [
                { name: 'x', value: '99' },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
          ],
          heap: [{ addr: '0x3010', type: 'Node / dict', value: '{ val: 99 }', refCount: 2, status: 'mutated' }],
          consoleOut: [],
        },
      },
      {
        id: 4,
        description: `update() returns and its stack frame pops. Back in main(): num is still ${param}, but box.val is 99.`,
        activeLineJava: 4,
        activeLinePython: 5,
        tone: 'found',
        stateSummary: `num=${param}, box.val=99`,
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'num', value: String(param) },
                { name: 'box', value: 'ref @ 0x3010', pointsTo: '0x3010' },
              ],
            },
          ],
          heap: [{ addr: '0x3010', type: 'Node / dict', value: '{ val: 99 }', refCount: 1, status: 'mutated' }],
          consoleOut: [`num = ${param}, box.val = 99`],
        },
      },
    ],
  },
  {
    id: 'gc',
    title: 'Heap Allocation & Garbage Collection',
    subtitle: 'Watch reference counts drop to 0 and GC sweep reclaim unreachable Heap blocks.',
    javaCode: [
      'Node n1 = new Node(10);',
      'Node n2 = new Node(20);',
      'n1.next = n2;',
      'n2 = null; // still reachable via n1',
      'n1 = null; // both unreachable -> GC!',
    ],
    pythonCode: [
      'n1 = Node(10)',
      'n2 = Node(20)',
      'n1.next = n2',
      'n2 = None   # refcount(Node 20) == 1',
      'n1 = None   # refcounts == 0 -> GC!',
    ],
    buildSteps: () => [
      {
        id: 0,
        description: 'Allocate Node(10) @ 0xA1 and Node(20) @ 0xB2 on the Heap.',
        activeLineJava: 2,
        activeLinePython: 2,
        tone: 'insert',
        stateSummary: '2 live objects on heap',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'n1', value: 'ref @ 0xA1', pointsTo: '0xA1' },
                { name: 'n2', value: 'ref @ 0xB2', pointsTo: '0xB2' },
              ],
            },
          ],
          heap: [
            { addr: '0xA1', type: 'Node', value: '{ val: 10, next: null }', refCount: 1, status: 'live' },
            { addr: '0xB2', type: 'Node', value: '{ val: 20, next: null }', refCount: 1, status: 'live' },
          ],
          consoleOut: [],
        },
      },
      {
        id: 1,
        description: 'Link n1.next = n2: Node(20) @ 0xB2 now has 2 incoming references (stack n2 + n1.next).',
        activeLineJava: 3,
        activeLinePython: 3,
        tone: 'active',
        stateSummary: '0xB2 refCount = 2',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'n1', value: 'ref @ 0xA1', pointsTo: '0xA1' },
                { name: 'n2', value: 'ref @ 0xB2', pointsTo: '0xB2' },
              ],
            },
          ],
          heap: [
            { addr: '0xA1', type: 'Node', value: '{ val: 10, next: 0xB2 }', refCount: 1, status: 'mutated' },
            { addr: '0xB2', type: 'Node', value: '{ val: 20, next: null }', refCount: 2, status: 'live' },
          ],
          consoleOut: [],
        },
      },
      {
        id: 2,
        description: 'Set n2 = null: 0xB2 is still alive because n1.next holds a reference to it.',
        activeLineJava: 4,
        activeLinePython: 4,
        tone: 'compare',
        stateSummary: 'n2=null, 0xB2 reachable via 0xA1',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'n1', value: 'ref @ 0xA1', pointsTo: '0xA1' },
                { name: 'n2', value: 'null', pointsTo: undefined },
              ],
            },
          ],
          heap: [
            { addr: '0xA1', type: 'Node', value: '{ val: 10, next: 0xB2 }', refCount: 1, status: 'live' },
            { addr: '0xB2', type: 'Node', value: '{ val: 20, next: null }', refCount: 1, status: 'live' },
          ],
          consoleOut: [],
        },
      },
      {
        id: 3,
        description: 'Set n1 = null: 0xA1 drops to refCount 0 -> unreachable, so 0xB2 becomes unreachable too.',
        activeLineJava: 5,
        activeLinePython: 5,
        tone: 'delete',
        stateSummary: 'Both objects marked unreachable',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'n1', value: 'null' },
                { name: 'n2', value: 'null' },
              ],
            },
          ],
          heap: [
            { addr: '0xA1', type: 'Node', value: '{ val: 10, next: 0xB2 }', refCount: 0, status: 'unreachable' },
            { addr: '0xB2', type: 'Node', value: '{ val: 20, next: null }', refCount: 0, status: 'unreachable' },
          ],
          consoleOut: ['GC Mark phase: 0xA1, 0xB2 unreachable'],
        },
      },
      {
        id: 4,
        description: 'Garbage Collector sweep phase frees 0xA1 and 0xB2 back to the free memory pool.',
        activeLineJava: 5,
        activeLinePython: 5,
        tone: 'found',
        stateSummary: 'Heap reclaimed cleanly',
        state: {
          frames: [
            {
              id: 'main',
              fnName: 'main()',
              returnAddr: 'OS exit',
              active: true,
              locals: [
                { name: 'n1', value: 'null' },
                { name: 'n2', value: 'null' },
              ],
            },
          ],
          heap: [
            { addr: '0xA1', type: 'Freed Block', value: '<reclaimed>', refCount: 0, status: 'freed' },
            { addr: '0xB2', type: 'Freed Block', value: '<reclaimed>', refCount: 0, status: 'freed' },
          ],
          consoleOut: ['GC Mark phase: 0xA1, 0xB2 unreachable', 'GC Sweep complete: freed 2 allocations'],
        },
      },
    ],
  },
];

interface MemoryLabViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

export const MemoryLabView: React.FC<MemoryLabViewProps> = ({ defaultLanguage, onInspect }) => {
  const [presetId, setPresetId] = useState<MemoryPresetId>('references');
  const [param, setParam] = useState(4);
  const [codeLang, setCodeLang] = useState<CodeLanguage>(defaultLanguage);

  const preset = useMemo(
    () => MEMORY_PRESETS.find((p) => p.id === presetId) ?? MEMORY_PRESETS[0],
    [presetId],
  );

  const initialSteps = useMemo(() => preset.buildSteps(param), [preset, param]);
  const playback = useStepPlayback(initialSteps, 1, false);

  function selectPreset(nextId: MemoryPresetId) {
    setPresetId(nextId);
    const nextPreset = MEMORY_PRESETS.find((p) => p.id === nextId) ?? MEMORY_PRESETS[0];
    const nextParam = nextId === 'recursion' ? 4 : 10;
    setParam(nextParam);
    playback.loadSteps(nextPreset.buildSteps(nextParam), false);
    onInspect?.('Memory Lab Preset', nextPreset.title);
  }

  function applyParam(nextVal: number) {
    setParam(nextVal);
    playback.loadSteps(preset.buildSteps(nextVal), false);
  }

  const state = playback.currentStep?.state;
  const activeLine =
    codeLang === 'java' ? playback.currentStep?.activeLineJava : playback.currentStep?.activeLinePython;
  const codeLines = codeLang === 'java' ? preset.javaCode : preset.pythonCode;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
      {/* Header & Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Memory Visualization Lab
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{preset.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {presetId !== 'gc' && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <span>{presetId === 'recursion' ? 'Input n:' : 'Initial value:'}</span>
              <input
                type="number"
                min={presetId === 'recursion' ? 2 : 1}
                max={presetId === 'recursion' ? 5 : 99}
                value={param}
                onChange={(e) => applyParam(Number(e.target.value) || 3)}
                className="w-14 px-1.5 py-0.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono tabular-nums"
              />
            </label>
          )}

          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCodeLang('java')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                codeLang === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-500'
              }`}
            >
              Java
            </button>
            <button
              type="button"
              onClick={() => setCodeLang('python')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                codeLang === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-500'
              }`}
            >
              Python
            </button>
          </div>
        </div>
      </div>

      {/* Preset Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {MEMORY_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPreset(p.id)}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              p.id === presetId
                ? 'border-cyan-500 bg-cyan-500/10 text-slate-900 dark:text-white'
                : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:border-cyan-500/40'
            }`}
          >
            <p className="text-xs font-semibold">{p.title}</p>
            <p className="text-[11px] opacity-75 mt-1 line-clamp-2">{p.subtitle}</p>
          </button>
        ))}
      </div>

      {/* Main 3-Column Stage: Code | Call Stack | Heap Memory Pool */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Code Execution & Step Description */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
            <span>Execution Trace</span>
            <span className="font-mono text-cyan-500 tabular-nums">
              Step {playback.currentIndex + 1} / {playback.steps.length}
            </span>
          </div>

          <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs space-y-1 border border-slate-800">
            {codeLines.map((line, i) => {
              const lineNum = i + 1;
              const isActive = activeLine === lineNum;
              return (
                <div
                  key={lineNum}
                  className={`flex items-start gap-2.5 px-2 py-1 rounded ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="w-4 text-right text-slate-500 select-none tabular-nums">{lineNum}</span>
                  <span className="whitespace-pre-wrap">{line}</span>
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            {playback.currentStep?.description}
          </div>

          {state && state.consoleOut.length > 0 && (
            <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/30 font-mono text-xs text-emerald-300 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-emerald-400 block">Console Output</span>
              {state.consoleOut.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </div>
          )}
        </div>

        {/* Call Stack Frames */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-white">
              <Layers className="w-4 h-4 text-cyan-500" />
              Call Stack Frames (LIFO)
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {state?.frames.length ?? 0} frames
            </span>
          </div>

          <div className="flex-1 flex flex-col-reverse gap-2.5 justify-start min-h-[260px] p-3 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
            {state?.frames.map((frame) => (
              <div
                key={frame.id}
                className={`p-3 rounded-lg border transition-all ${
                  frame.active
                    ? 'border-cyan-500 bg-cyan-500/10 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{frame.fnName}</span>
                  <span className="text-[11px] font-mono text-slate-500">ret: {frame.returnAddr}</span>
                </div>
                <div className="space-y-1">
                  {frame.locals.map((loc) => (
                    <div
                      key={loc.name}
                      className="flex items-center justify-between text-xs font-mono px-2 py-1 rounded bg-slate-100 dark:bg-slate-950/90"
                    >
                      <span className="text-purple-600 dark:text-purple-300 font-semibold">{loc.name}</span>
                      <span
                        className={
                          loc.pointsTo
                            ? 'text-cyan-600 dark:text-cyan-300'
                            : 'text-slate-700 dark:text-slate-200'
                        }
                      >
                        {loc.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Heap Memory Pool */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-purple-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-white">
              <HardDrive className="w-4 h-4 text-purple-500" />
              Heap Memory Pool
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {state?.heap.length ?? 0} blocks
            </span>
          </div>

          <div className="flex-1 space-y-2.5 min-h-[260px] p-3 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
            {state?.heap.map((obj) => {
              const badgeClass =
                obj.status === 'mutated'
                  ? 'border-amber-500/60 bg-amber-500/10'
                  : obj.status === 'unreachable'
                    ? 'border-rose-500/60 bg-rose-500/10'
                    : obj.status === 'freed'
                      ? 'border-slate-500/40 bg-slate-500/10 opacity-60'
                      : 'border-emerald-500/40 bg-emerald-500/10';
              return (
                <div key={obj.addr} className={`p-3 rounded-lg border ${badgeClass}`}>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-slate-900 dark:text-white">{obj.addr}</span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-300">
                      {obj.type} · refs: {obj.refCount}
                    </span>
                  </div>
                  <div className="mt-2 p-2 rounded bg-slate-950 text-cyan-300 font-mono text-xs">
                    {obj.value}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>State: {obj.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={playback.reset}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-500 cursor-pointer"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={playback.prev}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-500 cursor-pointer"
            title="Previous step"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={playback.isPlaying ? playback.pause : playback.play}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
          >
            {playback.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{playback.isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={playback.next}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-500 cursor-pointer"
            title="Next step"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Speed ({playback.speed.toFixed(1)}x)</span>
          <input
            type="range"
            min={0.5}
            max={3}
            step={0.5}
            value={playback.speed}
            onChange={(e) => playback.setSpeed(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
};
