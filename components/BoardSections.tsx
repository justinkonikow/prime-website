export type BoardListing = {
  id: string;
  address: string | null;
  listOfficeName: string;
  source_board: string;
  licence_type: string;
};

export type BoardBlock = {
  namespace: string;
  disclaimer: string;
  listings: BoardListing[];
};

export function BoardSections({ blocks }: { blocks: BoardBlock[] }) {
  return (
    <div data-board-sections="true">
      {blocks.map(block => (
        <section key={block.namespace} data-board={block.namespace}>
          <p>{block.disclaimer}</p>
          {block.listings.map(row => (
            <article key={row.id} data-listing-card="true">
              <p>{row.address || 'Address withheld'}</p>
              <p>Listing brokerage: {row.listOfficeName}</p>
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}
