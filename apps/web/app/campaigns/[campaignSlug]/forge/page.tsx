export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ForgePage({ params }: PageProps) {
  const { campaignSlug } = await params;

  return (
    <div>
      <h1>Forge</h1>
      <p>Session planning — coming in step 5.</p>
      <p>Campaign: {campaignSlug}</p>
    </div>
  );
}
