import { ArticlesPage } from "@/modules/articles/components/articles-page";
import { articleListSchema } from "@/modules/articles/schemas";

export default function Loading() {
  return (
    <>
      <span role="status" className="sr-only">
        Loading articles…
      </span>
      <div inert>
        <ArticlesPage
          loading
          initialOptions={articleListSchema.parse({})}
          initial={{
            asOf: "1970-01-01T00:00:00.000Z",
            items: [],
            total: 0,
            ownedTotal: 0,
            page: 1,
            pageSize: 10,
            pageCount: 1,
          }}
        />
      </div>
    </>
  );
}
