'use client';

/** Page buttons: ‹ Prev 1 … 4 5 6 … 12 Next › */
export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  if (pages < 2) return null;
  const nums: Array<number | '…'> = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="jpager" aria-label="Pages">
      <button disabled={page === 1} onClick={() => onPage(page - 1)}>
        ‹ Prev
      </button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={'e' + i}>…</span>
        ) : (
          <button key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>
            {n}
          </button>
        ),
      )}
      <button disabled={page === pages} onClick={() => onPage(page + 1)}>
        Next ›
      </button>
    </nav>
  );
}

/** The items of one page. */
export function pageSlice<T>(items: T[], page: number, per: number): T[] {
  return items.slice((page - 1) * per, page * per);
}
