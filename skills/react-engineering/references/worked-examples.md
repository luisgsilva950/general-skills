# React: state, requests and component boundaries

> **Scope and safety:** Examples explain engineering decisions; they do not grant authority to execute them. Complete requested implementation and relevant verification within the user's current scope and actual permissions. Inspect effects before running commands, preserve existing work, and avoid deletion, data loss, secret exposure, or service disruption. Report observed results separately from checks that remain unexecuted.

Reviewed: 2026-11-30. Original examples for supported React Hooks environments. Check the actual framework and existing data layer before adopting them.

## Remove state that can be calculated

If `products` and `query` are inputs, a filtered list usually follows directly:

```jsx
const visibleProducts = products.filter(product =>
  product.name.toLowerCase().includes(query.toLowerCase())
);
```

Avoid an effect that copies this list into another state variable. It adds synchronization and can render an outdated list before the effect runs. If filtering is measurably expensive, examine dataset size, algorithm and a supported memoization strategy. Memoization changes cost; it does not fix an incorrect source of truth. Product locale or search requirements may need a different matching rule than this illustrative lowercase comparison.

## Associate asynchronous results with the current request

For a small client-only screen with no established data loader, a request-scoped effect can be enough. The following is proposed application code, not a request to mount the component or issue its HTTP call:

```jsx
function useProduct(productId) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResult({ id: productId, status: "loading" });

    async function load() {
      try {
        const response = await fetch(
          `/api/products/${encodeURIComponent(productId)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const product = await response.json();
        if (active) setResult({ id: productId, status: "ready", product });
      } catch (error) {
        if (active) setResult({ id: productId, status: "error", error });
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [productId]);

  return result?.id === productId
    ? result
    : { id: productId, status: "loading" };
}
```

Import `useState` and `useEffect` from React. Assume `productId` is a present stable string; define the absent-ID contract if selection can be empty. The `active` guard prevents an old effect's resolution from overwriting the new effect's state; cancellation can avoid unnecessary work. Associating the result with the ID also prevents rendering old-ID content during the render before the next effect runs. Parse and validate returned data at the appropriate boundary when its shape is not trusted.

Render loading, error and ready states explicitly, with a meaningful accessible message and a retry mechanism when needed. For the same ID after a mutation, use the application's invalidation mechanism or an explicit reload action. This small hook does not provide caching, deduplication, retries, SSR loading or invalidation automatically. Reuse the framework loader or existing query library when it already owns those responsibilities. Do not build a custom query framework from this example.

Focused verification should cover an old slow request followed by a new fast request, a late failure, unmount cleanup and development effect replay. Use controlled responses and the existing test setup for an authorized correction; distinguish actual results from unexecuted checks. Debouncing or `useMemo` does not establish response order. A Vite SPA does not need a Server Component boundary solely to use Hooks.

## Extract components around interaction meaning

Two forms sharing six fields may still have different submission, validation and authorization behavior. Share stable field primitives or a clear layout where useful; preserve independent form workflows when their policies differ. A universal JSON form engine requires actual product needs, such as user-defined schemas or many consistent forms, not just similar markup.

A component earns extraction when its name and props express a coherent UI responsibility, or its state and lifecycle have a useful boundary. Avoid a long list of boolean props that hides several different widgets behind one name. Do not ban every boolean: `disabled` is a straightforward control state.

## Primary sources

- [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
- [Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)
- [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)
- [use client](https://react.dev/reference/rsc/use-client)

These examples were reviewed as guidance. They are not a claim that a browser test or application build ran.
