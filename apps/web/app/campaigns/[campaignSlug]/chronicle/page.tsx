export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ campaignSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ChroniclePage({ params }: PageProps) {
  const { campaignSlug } = await params;

  return (
    <div>
      <h1>Chronicle</h1>
      <p>Recap, divergence detection, and session memory — coming in step 8.</p>
      <p>Campaign: {campaignSlug}</p>
    </div>
  );
}
