export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TablePage({ params }: PageProps) {
  const { campaignSlug } = await params;

  return (
    <div>
      <h1>Table</h1>
      <p>Virtual tabletop — deferred (conditional stretch goal).</p>
      <p>Campaign: {campaignSlug}</p>
    </div>
  );
}
