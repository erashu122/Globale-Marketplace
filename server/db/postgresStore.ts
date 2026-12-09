import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool } from 'pg';

interface StoreTransaction<State> {
  state: State;
  dirty: boolean;
}

export class PostgresStore<State extends object> {
  private readonly pool: Pool;
  private readonly transaction = new AsyncLocalStorage<StoreTransaction<State>>();

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 5000,
      statement_timeout: 15000,
    });
    this.pool.on('error', (error: Error) => {
      console.error('Idle PostgreSQL connection failed:', error.message);
    });
  }

  async initialize(initialState: () => State): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1, $2)', [440417, 1]);
      await client.query(`
        CREATE TABLE IF NOT EXISTS public.marketplace_store (
          id smallint PRIMARY KEY CHECK (id = 1),
          state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      const existing = await client.query('SELECT id FROM public.marketplace_store WHERE id = 1');
      if (existing.rowCount === 0) {
        await client.query(
          'INSERT INTO public.marketplace_store (id, state) VALUES (1, $1::jsonb)',
          [JSON.stringify(initialState())]
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  get state(): State {
    return this.currentTransaction().state;
  }

  markDirty(): void {
    this.currentTransaction().dirty = true;
  }

  private currentTransaction(): StoreTransaction<State> {
    const context = this.transaction.getStore();
    if (!context) throw new Error('Marketplace store accessed outside a PostgreSQL transaction.');
    return context;
  }

  async run<Result>(operation: () => Promise<Result>): Promise<Result> {
    if (this.transaction.getStore()) return operation();

    const client = await this.pool.connect();
    let discardClient = false;
    try {
      await client.query('BEGIN');
      const { rows } = await client.query<{ state: State }>(
        'SELECT state FROM public.marketplace_store WHERE id = 1 FOR UPDATE'
      );
      const row = rows[0];
      if (!row) throw new Error('The marketplace_store row is missing.');

      const context = { state: row.state, dirty: false };
      const result = await this.transaction.run(context, operation);

      if (context.dirty) {
        await client.query(
          'UPDATE public.marketplace_store SET state = $1::jsonb, updated_at = now() WHERE id = 1',
          [JSON.stringify(context.state)]
        );
      }
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => { discardClient = true; });
      throw error;
    } finally {
      client.release(discardClient);
    }
  }
}
