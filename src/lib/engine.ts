"use client";

export interface EngineScore {
  type: "cp" | "mate";
  value: number;
}

export interface EngineLine {
  rank: number;
  depth: number;
  score: EngineScore;
  pv: string[];
}

export interface EngineSnapshot {
  fen: string;
  depth: number;
  lines: EngineLine[];
  bestMove: string | null;
}

export interface AnalyzeOptions {
  multiPv?: number;
  depth?: number;
  movetime?: number;
  onUpdate?: (snapshot: EngineSnapshot) => void;
}

export interface BestMoveOptions {
  skill: number;
  depth: number;
  movetime: number;
}

export interface BestMove {
  uci: string;
  from: string;
  to: string;
  promotion?: string;
  score: EngineScore | null;
  depth: number;
}

export class EngineCancelled extends Error {
  constructor() {
    super("Engine search cancelled");
    this.name = "EngineCancelled";
  }
}

interface Job {
  kind: "analyse" | "move";
  fen: string;
  multiPv: number;
  skill: number;
  depth: number;
  movetime: number;
  onUpdate?: (snapshot: EngineSnapshot) => void;
  resolve: (snapshot: EngineSnapshot) => void;
  reject: (error: Error) => void;
  lines: Map<number, EngineLine>;
  bestMove: string | null;
  cancelled: boolean;
  lastEmit: number;
}

const ENGINE_URL = "/engine/stockfish.js";
const INIT_TIMEOUT_MS = 20000;
const UPDATE_INTERVAL_MS = 120;

export class StockfishEngine {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private initResolve: (() => void) | null = null;
  private initReject: ((error: Error) => void) | null = null;
  private initTimer: ReturnType<typeof setTimeout> | null = null;
  private active: Job | null = null;
  private pending: Job | null = null;
  private stopRequested = false;
  private disposed = false;

  ready = false;
  failed = false;

  init(): Promise<void> {
    if (this.disposed) {
      return Promise.reject(new Error("The engine has been shut down."));
    }
    if (this.ready) return Promise.resolve();
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<void>((resolve, reject) => {
      this.initResolve = resolve;
      this.initReject = reject;

      try {
        this.worker = new Worker(ENGINE_URL);
      } catch (error) {
        this.fail(error instanceof Error ? error : new Error("Could not start the engine."));
        return;
      }

      this.worker.onmessage = (event) => {
        const text = typeof event.data === "string" ? event.data : String(event.data);
        this.handleLine(text);
      };

      this.worker.onerror = () => {
        this.fail(new Error("The chess engine could not be loaded."));
      };

      this.initTimer = setTimeout(() => {
        this.fail(new Error("The chess engine took too long to start."));
      }, INIT_TIMEOUT_MS);

      this.post("uci");
    });

    return this.initPromise;
  }

  private post(command: string): void {
    this.worker?.postMessage(command);
  }

  private fail(error: Error): void {
    if (this.failed) return;
    this.failed = true;
    this.ready = false;

    if (this.initTimer) {
      clearTimeout(this.initTimer);
      this.initTimer = null;
    }

    this.initReject?.(error);
    this.initResolve = null;
    this.initReject = null;
    this.initPromise = null;

    if (this.active) {
      this.active.reject(error);
      this.active = null;
    }
    if (this.pending) {
      this.pending.reject(error);
      this.pending = null;
    }

    this.worker?.terminate();
    this.worker = null;
  }

  private handleLine(line: string): void {
    if (line === "uciok") {
      this.post("setoption name Hash value 16");
      this.post("setoption name MultiPV value 1");
      this.post("setoption name Skill Level value 20");
      this.post("isready");
      return;
    }

    if (line === "readyok") {
      if (!this.ready) {
        this.ready = true;
        if (this.initTimer) {
          clearTimeout(this.initTimer);
          this.initTimer = null;
        }
        this.initResolve?.();
        this.initResolve = null;
        this.initReject = null;
      }
      return;
    }

    if (line.startsWith("info ")) {
      this.readInfo(line);
      return;
    }

    if (line.startsWith("bestmove")) {
      this.finishSearch(line);
    }
  }

  private readInfo(line: string): void {
    const job = this.active;
    if (!job) return;

    const depthMatch = line.match(/\bdepth (\d+)/);
    const multipvMatch = line.match(/\bmultipv (\d+)/);
    const scoreMatch = line.match(/\bscore (cp|mate) (-?\d+)/);
    const pvMatch = line.match(/\bpv (.+)$/);

    if (!depthMatch || !scoreMatch || !pvMatch) return;

    const rank = multipvMatch ? Number(multipvMatch[1]) : 1;
    const pv = pvMatch[1].trim().split(/\s+/);
    const score: EngineScore = {
      type: scoreMatch[1] as "cp" | "mate",
      value: Number(scoreMatch[2]),
    };

    if (pv.length === 0) return;

    job.lines.set(rank, {
      rank,
      depth: Number(depthMatch[1]),
      score,
      pv,
    });

    const now = performance.now();
    if (now - job.lastEmit > UPDATE_INTERVAL_MS) {
      job.lastEmit = now;
      this.emit(job);
    }
  }

  private snapshot(job: Job): EngineSnapshot {
    const lines = Array.from(job.lines.values()).sort((a, b) => a.rank - b.rank);

    return {
      fen: job.fen,
      depth: lines.reduce((max, line) => Math.max(max, line.depth), 0),
      lines,
      bestMove: job.bestMove,
    };
  }

  private emit(job: Job): void {
    job.onUpdate?.(this.snapshot(job));
  }

  private finishSearch(line: string): void {
    const job = this.active;
    if (!job) return;

    const match = line.match(/^bestmove\s+(\S+)/);
    const best = match?.[1] && match[1] !== "(none)" ? match[1] : null;

    job.bestMove = best;
    this.active = null;
    this.stopRequested = false;

    if (job.cancelled) {
      job.reject(new EngineCancelled());
    } else {
      try {
        this.emit(job);
      } catch {
        // A broken listener should not prevent the next search.
      }
      job.resolve(this.snapshot(job));
    }

    if (this.pending) {
      const next = this.pending;
      this.pending = null;
      this.start(next);
    }
  }

  private start(job: Job): void {
    if (this.failed) {
      job.reject(new Error("The chess engine is not available."));
      return;
    }

    this.active = job;
    this.stopRequested = false;
    job.lines.clear();
    job.bestMove = null;
    job.lastEmit = 0;

    this.post(`setoption name MultiPV value ${job.multiPv}`);
    this.post(`setoption name Skill Level value ${job.skill}`);
    this.post(`position fen ${job.fen}`);
    this.post(`go depth ${job.depth} movetime ${job.movetime}`);
  }

  private enqueue(job: Job): void {
    if (this.active) {
      job.cancelled = false;

      if (this.pending) {
        this.pending.cancelled = true;
        this.pending.reject(new EngineCancelled());
      }

      this.pending = job;

      if (!this.stopRequested) {
        this.stopRequested = true;
        this.active.cancelled = true;
        this.post("stop");
      }
      return;
    }

    this.start(job);
  }

  private run(
    options: {
      kind: "analyse" | "move";
      fen: string;
      multiPv: number;
      skill: number;
      depth: number;
      movetime: number;
      onUpdate?: (snapshot: EngineSnapshot) => void;
    },
  ): Promise<EngineSnapshot> {
    return this.init().then(
      () =>
        new Promise<EngineSnapshot>((resolve, reject) => {
          this.enqueue({
            ...options,
            resolve,
            reject,
            lines: new Map(),
            bestMove: null,
            cancelled: false,
            lastEmit: 0,
          });
        }),
    );
  }

  analyse(fen: string, options: AnalyzeOptions = {}): Promise<EngineSnapshot> {
    return this.run({
      kind: "analyse",
      fen,
      multiPv: options.multiPv ?? 3,
      skill: 20,
      depth: options.depth ?? 16,
      movetime: options.movetime ?? 1800,
      onUpdate: options.onUpdate,
    });
  }

  async findBestMove(fen: string, options: BestMoveOptions): Promise<BestMove> {
    const snapshot = await this.run({
      kind: "move",
      fen,
      multiPv: 1,
      skill: options.skill,
      depth: options.depth,
      movetime: options.movetime,
    });

    const uci = snapshot.bestMove;
    if (!uci || uci.length < 4) {
      throw new Error("The engine did not return a move.");
    }

    const line = snapshot.lines[0];

    return {
      uci,
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length > 4 ? uci[4] : undefined,
      score: line?.score ?? null,
      depth: snapshot.depth,
    };
  }

  cancel(): void {
    this.pending?.reject(new EngineCancelled());
    this.pending = null;

    if (this.active) {
      this.active.cancelled = true;
      if (!this.stopRequested) {
        this.stopRequested = true;
        this.post("stop");
      }
    }
  }

  dispose(): void {
    this.cancel();
    this.disposed = true;
    this.ready = false;
    this.worker?.terminate();
    this.worker = null;
  }
}

let sharedEngine: StockfishEngine | null = null;

export function getStockfish(): StockfishEngine {
  if (!sharedEngine) sharedEngine = new StockfishEngine();
  return sharedEngine;
}
