import { Chess } from 'chess.js'
import { parseBestMove, parseInfo, type EngineLine } from './uci'

/** Verbindung zu einem UCI-Prozess. Im Browser ein Web Worker, in Tests austauschbar. */
export interface Transport {
  send(command: string): void
  onLine(listener: (line: string) => void): void
  onError(listener: (error: Error) => void): void
  close(): void
}

export interface SearchRequest {
  startFen?: string
  /** Bisherige Züge in UCI-Schreibweise, damit die Engine Wiederholungen erkennt */
  moves: string[]
  depth: number
  candidates?: number
  signal?: AbortSignal
}

export interface SearchResult {
  bestMove: string | null
  lines: EngineLine[]
}

interface Job {
  request: SearchRequest
  resolve(result: SearchResult): void
  reject(error: Error): void
}

const abortError = () => new DOMException('Berechnung abgebrochen', 'AbortError')

/**
 * Arbeitet Suchen streng nacheinander ab. Eine abgebrochene Suche wird erst
 * verlassen, wenn ihre bestmove-Zeile da ist. So kann eine alte Antwort nie
 * einer neuen Stellung zugeordnet werden.
 */
export class Engine {
  private queue: Job[] = []
  private current: (Job & { side: 'w' | 'b'; lines: Map<number, EngineLine> }) | null = null
  private failure: Error | null = null

  constructor(private readonly transport: Transport) {
    transport.onLine((line) => this.handleLine(line))
    transport.onError((error) => this.fail(error))
    transport.send('uci')
  }

  get failed(): boolean {
    return this.failure !== null
  }

  search(request: SearchRequest): Promise<SearchResult> {
    return new Promise((resolve, reject) => {
      if (this.failure) return reject(this.failure)
      if (request.signal?.aborted) return reject(abortError())
      const job: Job = { request, resolve, reject }
      request.signal?.addEventListener('abort', () => this.abort(job), { once: true })
      this.queue.push(job)
      this.next()
    })
  }

  dispose(): void {
    this.fail(abortError())
    this.transport.close()
  }

  private abort(job: Job): void {
    if (this.current?.request === job.request) this.transport.send('stop')
    else this.queue = this.queue.filter((queued) => queued !== job)
    job.reject(abortError())
  }

  private next(): void {
    if (this.current) return
    const job = this.queue.shift()
    if (!job) return
    const { startFen, moves, depth, candidates = 1 } = job.request
    const start = startFen ? new Chess(startFen).turn() : 'w'
    const side = moves.length % 2 === 0 ? start : start === 'w' ? 'b' : 'w'
    this.current = { ...job, side, lines: new Map() }
    const position = startFen ? `fen ${startFen}` : 'startpos'
    this.transport.send(`setoption name MultiPV value ${candidates}`)
    this.transport.send(
      `position ${position}${moves.length > 0 ? ` moves ${moves.join(' ')}` : ''}`,
    )
    this.transport.send(`go depth ${depth}`)
  }

  private handleLine(text: string): void {
    const job = this.current
    if (!job) return
    const bestMove = parseBestMove(text)
    if (bestMove !== undefined) {
      this.current = null
      const lines = [...job.lines.values()].sort((a, b) => a.rank - b.rank)
      job.resolve({ bestMove, lines })
      this.next()
      return
    }
    const line = parseInfo(text, job.side)
    if (line) job.lines.set(line.rank, line)
  }

  private fail(error: Error): void {
    if (this.failure) return
    this.failure = error
    this.current?.reject(error)
    for (const job of this.queue) job.reject(error)
    this.current = null
    this.queue = []
  }
}
