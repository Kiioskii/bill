type Result = { data: unknown; error: unknown };

/**
 * Łańcuchowy mock zapytania supabase-js: każda metoda zwraca builder,
 * a `await builder` / `.single()` / `.maybeSingle()` zwraca `result`.
 * `calls` pozwala sprawdzić np. filtry `.eq(...)`.
 */
export function createQueryMock(result: Result = { data: null, error: null }) {
  const calls: Array<[string, unknown[]]> = [];
  const builder: Record<string, unknown> & {
    calls: typeof calls;
    eqFilters: () => Array<[unknown, unknown]>;
  } = {
    calls,
    eqFilters: () =>
      calls
        .filter(([m]) => m === 'eq')
        .map(([, args]) => [args[0], args[1]] as [unknown, unknown]),
  };
  for (const method of [
    'select',
    'insert',
    'update',
    'delete',
    'eq',
    'range',
  ]) {
    builder[method] = jest.fn((...args: unknown[]) => {
      calls.push([method, args]);
      return builder;
    });
  }
  builder.single = jest.fn(() => Promise.resolve(result));
  builder.maybeSingle = jest.fn(() => Promise.resolve(result));
  builder.then = (
    resolve: (value: Result) => unknown,
    reject: (reason: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);
  return builder;
}

export type QueryMock = ReturnType<typeof createQueryMock>;

/** Kolejne wywołania supabase.from(table) zwracają kolejne mocki z listy. */
export function queueQueries(
  fromMock: jest.Mock,
  queries: Array<[table: string, query: QueryMock]>,
) {
  const queue = [...queries];
  fromMock.mockImplementation((table: string) => {
    const next = queue.shift();
    if (!next) throw new Error(`Unexpected supabase.from('${table}')`);
    expect(table).toBe(next[0]);
    return next[1];
  });
}
