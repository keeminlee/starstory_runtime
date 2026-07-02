import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/server/getAuthSession";
import { NewCampaignForm } from "@/components/onboarding/new-campaign";
import { ImportCampaignForm } from "@/components/onboarding/import-campaign";

export const dynamic = "force-dynamic";

/**
 * /campaigns/new — new campaign wizard.
 *
 * Server component. Guards the route: unauthenticated users are redirected to
 * the sign-in surface (next-auth default: /api/auth/signin).
 *
 * Renders two side-by-side panels:
 *   A. "Start fresh"  — NewCampaignForm (name + description + slug)
 *   B. "Import existing" — ImportCampaignForm (.md/.txt folder or file pick)
 *
 * Both client islands POST to /api/campaigns and redirect to
 * /campaigns/{slug}/workspace on success.
 */
export default async function NewCampaignPage() {
  const session = await getAuthSession();
  if (!session?.user) {
    redirect("/api/auth/signin");
  }

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-serif font-semibold text-foreground">
            New campaign
          </h1>
          <p className="mt-2 text-muted-foreground">
            Start from scratch or bring in your existing campaign notes.
          </p>
        </div>

        {/* Two-panel layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Panel A: Start fresh */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-foreground">Start fresh</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Name your campaign and dive in. Empty planning and recap folders
                are created for you.
              </p>
            </div>
            <NewCampaignForm />
          </section>

          {/* Panel B: Import existing */}
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-foreground">Import existing</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Upload your <code>.md</code> or <code>.txt</code> campaign notes —
                optionally as a whole folder to preserve nested structure.
              </p>
            </div>
            <ImportCampaignForm />
          </section>
        </div>
      </div>
    </div>
  );
}
