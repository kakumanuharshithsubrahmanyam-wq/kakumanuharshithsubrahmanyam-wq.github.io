/* Python execution worker: real CPython via Pyodide (WebAssembly). */
const BASE = 'https://cdn.jsdelivr.net/npm/pyodide@0.27.8/';

let py = null;
let runner = null;

const RUNNER_SRC = `
import sys, io, traceback

def _si_run(code, inp):
    stdin = io.StringIO(inp)
    out = io.StringIO()

    def _input(prompt=''):
        line = stdin.readline()
        if line == '':
            raise EOFError('EOF when reading a line')
        return line.rstrip('\\n').rstrip('\\r')

    g = {'__name__': '__main__', '__builtins__': __builtins__, 'input': _input}
    old = (sys.stdout, sys.stderr, sys.stdin)
    sys.stdout = out
    sys.stderr = out
    sys.stdin = stdin
    err = ''
    try:
        sys.setrecursionlimit(20000)
        exec(compile(code, 'solution.py', 'exec'), g)
    except SystemExit:
        pass
    except BaseException as e:
        tb = e.__traceback__
        if tb is not None and tb.tb_next is not None:
            tb = tb.tb_next
        err = ''.join(traceback.format_exception(type(e), e, tb))
    finally:
        sys.stdout, sys.stderr, sys.stdin = old
        g.clear()
    return [out.getvalue(), err]
`;

async function boot() {
  importScripts(BASE + 'pyodide.js');
  py = await self.loadPyodide({ indexURL: BASE });
  py.runPython(RUNNER_SRC);
  runner = py.globals.get('_si_run');
}

self.onmessage = async (ev) => {
  const msg = ev.data || {};

  if (msg.type === 'boot') {
    try {
      await boot();
      self.postMessage({ type: 'ready', version: py.version });
    } catch (e) {
      self.postMessage({ type: 'bootfail', error: String((e && e.message) || e) });
    }
    return;
  }

  if (msg.type === 'run') {
    if (!runner) {
      self.postMessage({ type: 'result', id: msg.id, stdout: '', error: 'Python engine is not ready.' });
      return;
    }
    const t0 = performance.now();
    try {
      const res = runner(msg.code, msg.input || '');
      const stdout = res.get(0);
      const error = res.get(1);
      res.destroy();
      self.postMessage({
        type: 'result', id: msg.id, stdout, error, ms: Math.round(performance.now() - t0)
      });
    } catch (e) {
      self.postMessage({
        type: 'result', id: msg.id, stdout: '',
        error: String((e && e.message) || e), ms: Math.round(performance.now() - t0)
      });
    }
  }
};
