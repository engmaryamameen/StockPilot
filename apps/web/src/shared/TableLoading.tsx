export function TableLoadingRows({ columns }: { columns: number }) {
  return (
    <>
      {[0, 1, 2].map((row) => (
        <tr className="table-loading-row" key={row} aria-hidden="true">
          {Array.from({ length: columns }, (_, column) => (
            <td
              className={column === 0 ? "row-number" : undefined}
              key={column}
            >
              <span className="skeleton" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function MobileLoadingCards() {
  return (
    <>
      {[0, 1, 2].map((row) => (
        <article
          className="mobile-record mobile-loading-record"
          key={row}
          aria-hidden="true"
        >
          <span className="skeleton mobile-loading-title" />
          <div className="mobile-loading-details">
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
          <span className="skeleton mobile-loading-action" />
        </article>
      ))}
    </>
  );
}
