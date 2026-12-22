const PYODIDE_VERSION = '0.28.0';
// shortcut: Pyodide loads from public CDNs without SRI (importScripts has no integrity option); self-host when a strict supply-chain boundary is required.
const CDNS = [
  `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`,
  `https://unpkg.com/pyodide@${PYODIDE_VERSION}/full/`,
];

const HELPERS_PY = String.raw`
import sys, io, time, ast, json, traceback

class _T(Exception):
    pass

def _norm(s):
    ls = [l.rstrip() for l in s.replace(chr(13), "").splitlines()]
    while ls and ls[-1] == "":
        ls.pop()
    return chr(10).join(ls)

def _eq(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) < 1e-9
    return a == b

def _run(src, gns, stdin_text, limit):
    out, err = io.StringIO(), io.StringIO()
    so, se, si = sys.stdout, sys.stderr, sys.stdin
    sys.stdout, sys.stderr, sys.stdin = out, err, io.StringIO(stdin_text)
    start = time.monotonic()
    def tr(frame, event, arg):
        if time.monotonic() - start > limit:
            raise _T()
        return tr
    st = "ok"
    try:
        code = compile(src, "<программа>", "exec")
        sys.settrace(tr)
        exec(code, gns)
    except _T:
        st = "timeout"
    except SystemExit:
        pass
    except BaseException:
        st = "error"
        err.write(traceback.format_exc())
    finally:
        sys.settrace(None)
        sys.stdout, sys.stderr, sys.stdin = so, se, si
    return {"status": st, "out": out.getvalue(), "err": err.getvalue()}

def _dotted(node):
    parts = []
    while isinstance(node, ast.Attribute):
        parts.append(node.attr)
        node = node.value
    if isinstance(node, ast.Name):
        parts.append(node.id)
        return ".".join(reversed(parts))
    return ""


def _missing_ast(src, needs):
    try:
        tree = ast.parse(src)
    except SyntaxError as e:
        return ["Сначала исправьте синтаксис: " + str(e.msg) + " (строка " + str(e.lineno) + ")"]
    nodes = list(ast.walk(tree))
    miss = []
    for need in needs:
        k = need["need"]
        ok = False
        if k == "while":
            ok = any(isinstance(n, ast.While) for n in nodes)
        elif k == "while-true":
            ok = any(isinstance(n, ast.While) and isinstance(n.test, ast.Constant) and n.test.value is True for n in nodes)
        elif k == "for":
            ok = any(isinstance(n, ast.For) for n in nodes)
        elif k == "for-range":
            ok = any(isinstance(n, ast.For) and isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) and n.iter.func.id == "range" for n in nodes)
        elif k == "for-else":
            ok = any(isinstance(n, ast.For) and bool(n.orelse) for n in nodes)
        elif k == "def":
            ok = any(isinstance(n, ast.FunctionDef) for n in nodes)
        elif k == "lambda":
            ok = any(isinstance(n, ast.Lambda) for n in nodes)
        elif k == "try":
            ok = any(isinstance(n, ast.Try) for n in nodes)
        elif k == "listcomp":
            ok = any(isinstance(n, ast.ListComp) for n in nodes)
        elif k == "listcomp-if":
            ok = any(isinstance(n, ast.ListComp) and any(g.ifs for g in n.generators) for n in nodes)
        elif k.startswith("import:"):
            mod = k.split(":", 1)[1]
            for n in nodes:
                if isinstance(n, ast.Import) and any(a.name == mod or a.name.split(".")[0] == mod for a in n.names):
                    ok = True
                if isinstance(n, ast.ImportFrom) and n.module == mod:
                    ok = True
        elif k.startswith("call:"):
            target = k.split(":", 1)[1]
            for n in nodes:
                if not isinstance(n, ast.Call):
                    continue
                f = n.func
                if isinstance(f, ast.Name) and f.id == target:
                    ok = True
                elif isinstance(f, ast.Attribute):
                    path = _dotted(f)
                    if path == target or ("." not in target and f.attr == target):
                        ok = True
        elif k == "recursion" or k.startswith("recursion:"):
            want = k.split(":", 1)[1] if ":" in k else None
            for n in nodes:
                if isinstance(n, ast.FunctionDef) and (want is None or n.name == want):
                    for c in ast.walk(n):
                        if isinstance(c, ast.Call) and isinstance(c.func, ast.Name) and c.func.id == n.name:
                            ok = True
        if not ok:
            miss.append(need["msg"])
    return miss

def run_code(p):
    return _run(p["code"], {"__name__": "__main__"}, p.get("stdin", ""), p.get("limit", 3))

def run_check(p):
    src, tests, limit = p["code"], p["tests"], p.get("limit", 4)
    miss = _missing_ast(src, p.get("ast", []))
    if miss:
        return {"kind": "ast", "missing": miss}
    rows = []
    for t in tests:
        if "calls" in t:
            gns = {"__name__": "__main__"}
            r = _run(src, gns, "", limit)
            label = "вызовы: " + ", ".join(c[0] + "(" + ", ".join(map(repr, c[1])) + ")" for c in t["calls"])
            if r["status"] != "ok":
                why = "превышено время выполнения" if r["status"] == "timeout" else "ошибка при выполнении"
                rows.append({"ok": False, "label": label, "expect": json.dumps(t["expected"], ensure_ascii=False), "got": why + chr(10) + r["out"] + r["err"]})
                continue
            gots = []
            ok = True
            errm = ""
            guard = [time.monotonic()]
            def tr2(frame, event, arg):
                if time.monotonic() - guard[0] > limit:
                    raise _T()
                return tr2
            sys.settrace(tr2)
            try:
                for c in t["calls"]:
                    name, args = c[0], c[1]
                    kw = dict(c[2]) if len(c) > 2 else {}
                    fn = gns.get(name)
                    if not callable(fn):
                        ok, errm = False, "Функция " + name + " не найдена"
                        gots.append(None)
                        continue
                    guard[0] = time.monotonic()
                    try:
                        gots.append(fn(*args, **kw))
                    except _T:
                        ok, errm = False, "Превышено время выполнения (" + str(limit) + " с) в функции " + name + " — вероятно, цикл внутри не завершается"
                        gots.append(None)
                    except BaseException as e:
                        ok, errm = False, "Ошибка при вызове %s(%s): %s: %s" % (name, ", ".join(map(repr, args)), type(e).__name__, e)
                        gots.append(None)
            finally:
                sys.settrace(None)
            if ok:
                for i, exp in enumerate(t["expected"]):
                    got = gots[i] if i < len(gots) else None
                    if not _eq(got, exp):
                        ok = False
            rows.append({"ok": ok, "label": label, "expect": json.dumps(t["expected"], ensure_ascii=False), "got": errm if errm else json.dumps(gots, ensure_ascii=False)})
        else:
            gns = {"__name__": "__main__"}
            r = _run(src, gns, t.get("stdin", ""), limit)
            got = r["out"]
            if r["status"] == "timeout":
                got += "\n[превышено время выполнения — проверьте, завершается ли цикл]"
            elif r["status"] == "error":
                got += r["err"]
            rows.append({"ok": r["status"] == "ok" and _norm(got) == _norm(t["expected"]), "stdin": t.get("stdin", ""), "expect": t["expected"], "got": got})
    if not tests:
        r = _run(src, {"__name__": "__main__"}, "", limit)
        if r["status"] == "ok":
            rows.append({"ok": True, "label": "запуск программы", "expect": "выполнено без ошибок", "got": "выполнено"})
        else:
            why = "превышено время выполнения" if r["status"] == "timeout" else "ошибка при выполнении"
            rows.append({"ok": False, "label": "запуск программы", "expect": "выполнено без ошибок", "got": why + chr(10) + r["out"] + r["err"]})
    return {"kind": "check", "allOk": all(r["ok"] for r in rows), "rows": rows}
`;

export interface RunResult {
  status: 'ok' | 'error' | 'timeout' | 'crash';
  out: string;
  err: string;
}

export interface CheckRow {
  ok: boolean;
  label?: string;
  stdin?: string;
  expect: string | unknown[];
  got: string;
}

export type CheckResult =
  | { kind: 'ast'; missing: string[] }
  | { kind: 'check'; allOk: boolean; rows: CheckRow[] };

interface PendingCall {
  resolve: (value: unknown) => void;
  timeout: number;
}

export type PyodideStage = 'idle' | 'downloading' | 'initializing' | 'ready';

let worker: Worker | null = null;
let readyPromise: Promise<void> | null = null;
let readyResolve: (() => void) | null = null;
let readyReject: ((error: Error) => void) | null = null;
const pending = new Map<number, PendingCall>();
let sequence = 0;
let pyodideStage: PyodideStage = 'idle';
const stageListeners = new Set<() => void>();

function setPyodideStage(next: PyodideStage) {
  if (pyodideStage === next) return;
  pyodideStage = next;
  stageListeners.forEach((listener) => listener());
}

export function getPyodideStage(): PyodideStage {
  return pyodideStage;
}

export function subscribePyodideStage(listener: () => void): () => void {
  stageListeners.add(listener);
  return () => {
    stageListeners.delete(listener);
  };
}

function resetRunner() {
  worker?.terminate();
  worker = null;
  readyPromise = null;
  readyResolve = null;
  readyReject = null;
  pending.clear();
  setPyodideStage('idle');
}

function makeWorker() {
  const source = `
self.onmessage = async function (event) {
  var message = event.data || {};
  if (message.type === 'init') {
    if (self.__ready) {
      self.postMessage({ type: 'ready' });
      return;
    }
    var cdns = message.cdns || [];
    var loaded = false;
    var lastError = null;
    for (var index = 0; index < cdns.length && !loaded; index += 1) {
      try {
        self.postMessage({ type: 'progress', stage: 'downloading' });
        importScripts(cdns[index] + 'pyodide.js');
        self.postMessage({ type: 'progress', stage: 'initializing' });
        self.pyodide = await loadPyodide({ indexURL: cdns[index] });
        loaded = true;
      } catch (error) {
        lastError = error;
      }
    }
    if (!loaded) {
      self.postMessage({ type: 'fatal', message: String((lastError && lastError.message) || lastError || 'Не удалось загрузить интерпретатор Python') });
      return;
    }
    self.pyodide.runPython(${JSON.stringify(HELPERS_PY)});
    self.__ready = true;
    self.postMessage({ type: 'ready' });
    return;
  }
  if (!self.__ready) {
    self.postMessage({ seq: message.seq, error: 'Интерпретатор ещё не загружен' });
    return;
  }
  try {
    var call = function (fn, payload) {
      self.pyodide.globals.set('__req', JSON.stringify(payload));
      return JSON.parse(self.pyodide.runPython('import json; json.dumps(' + fn + '(json.loads(__req)))'));
    };
    if (message.type === 'run') {
      self.postMessage({ seq: message.seq, result: call('run_code', message) });
      return;
    }
    if (message.type === 'check') {
      self.postMessage({ seq: message.seq, result: call('run_check', message) });
      return;
    }
  } catch (error) {
    self.postMessage({ seq: message.seq, error: String((error && error.message) || error) });
  }
};
`;
  return new Worker(URL.createObjectURL(new Blob([source], { type: 'application/javascript' })));
}

export function ensurePyodide(): Promise<void> {
  if (readyPromise) return readyPromise;
  readyPromise = new Promise<void>((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  worker = makeWorker();
  setPyodideStage('downloading');
  worker.onmessage = (event: MessageEvent) => {
    const message = event.data || {};
    if (message.type === 'progress') {
      setPyodideStage(message.stage === 'initializing' ? 'initializing' : 'downloading');
      return;
    }
    if (message.type === 'ready') {
      setPyodideStage('ready');
      readyResolve?.();
      readyResolve = null;
      readyReject = null;
      return;
    }
    if (message.type === 'fatal') {
      const error = new Error(String(message.message || 'Не удалось загрузить интерпретатор Python'));
      readyReject?.(error);
      resetRunner();
      return;
    }
    if (message.seq != null && pending.has(message.seq)) {
      const call = pending.get(message.seq)!;
      pending.delete(message.seq);
      window.clearTimeout(call.timeout);
      if (message.error) {
        call.resolve({ status: 'crash', out: '', err: String(message.error) });
      } else {
        call.resolve(message.result);
      }
    }
  };
  worker.onerror = (event) => {
    readyReject?.(new Error(event.message || 'Не удалось запустить интерпретатор Python'));
    resetRunner();
  };
  worker.postMessage({ type: 'init', cdns: CDNS });
  return readyPromise;
}

function callWorker<T>(type: 'run' | 'check', payload: Record<string, unknown>, softTimeout: number): Promise<T> {
  return ensurePyodide().then(() => new Promise<T>((resolve) => {
    if (!worker) {
      resolve({ status: 'crash', out: '', err: 'Интерпретатор не запущен' } as T);
      return;
    }
    const id = ++sequence;
    const timeout = window.setTimeout(() => {
      pending.delete(id);
      resetRunner();
      resolve({ status: 'crash', out: '', err: 'Программа не ответила вовремя — интерпретатор перезапущен.' } as T);
    }, softTimeout * 1000 + 8000);
    pending.set(id, { resolve: resolve as (value: unknown) => void, timeout });
    worker.postMessage({ seq: id, type, ...payload });
  }));
}

export function runPython(code: string, stdin = '', limit = 3): Promise<RunResult> {
  return callWorker<RunResult>('run', { code, stdin, limit }, limit);
}

export function checkPython(
  code: string,
  tests: unknown[],
  ast: unknown[] = [],
  limit = 4,
): Promise<CheckResult> {
  return callWorker<CheckResult>('check', { code, tests, ast, limit }, (tests.length + 1) * limit);
}

const ERROR_HINTS: Record<string, string> = {
  NameError: 'Python встретил имя, которого не знает. Обычно это опечатка или переменная, которую ещё не создали.',
  SyntaxError: 'Ошибка записи кода: Python не смог его прочитать. Проверьте скобки, кавычки и двоеточия.',
  IndentationError: 'Неверный отступ. Внутри блоков if/for/while/def строки сдвигаются на 4 пробела.',
  TypeError: 'Операция применена к значениям неподходящего типа — например, строку складывают с числом.',
  ValueError: 'Значение не подходит по содержанию — например, int("кот"): тип строка, но внутри не число.',
  ZeroDivisionError: 'Деление на ноль запрещено — проверьте делитель.',
  IndexError: 'Индекс вне диапазона: элемента с таким номером не существует.',
  KeyError: 'Такого ключа нет в словаре. Подстрахуйтесь методом get().',
  AttributeError: 'У значения такого типа нет такого метода — проверьте имя.',
  ModuleNotFoundError: 'Модуль с таким именем не найден — проверьте строку import.',
  RecursionError: 'Функция вызывает сама себя без условия выхода — добавьте базу рекурсии.',
  EOFError: 'input() не дождался ввода — добавьте строки во входные данные.',
  Timeout: 'Программа работала слишком долго и была остановлена — похоже, цикл не завершается.',
};

export interface FriendlyError {
  type: string;
  message: string;
  line: number | null;
  hint: string;
}

export function explainError(errorText: string): FriendlyError | null {
  if (!errorText || !errorText.trim()) return null;
  const text = errorText.replace(/\r/g, '');
  let line: number | null = null;
  const lineMatches = [...text.matchAll(/File "<[^"]*>", line (\d+)/g)];
  if (lineMatches.length > 0) line = Number(lineMatches[lineMatches.length - 1][1]);
  const lines = text.split('\n').filter((item) => item.trim());
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const match = lines[index].match(/^\s*([A-Za-z_]+(?:Error|Interrupt))\s*:?\s*(.*)$/);
    if (match) {
      return {
        type: match[1],
        message: match[2],
        line,
        hint: ERROR_HINTS[match[1]] || 'Ошибка выполнения — прочитайте сообщение Python ниже.',
      };
    }
  }
  if (/превышено время выполнения/.test(text)) {
    return { type: 'Timeout', message: '', line, hint: ERROR_HINTS.Timeout };
  }
  return null;
}
