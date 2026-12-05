import { FinalizationWorkspace } from '../../../../features/calendar-projects/finalization-workspace';

export const metadata = { title: 'LumiCal | Finalize calendar', robots: { index: false, follow: false } };
export default async function FinalizeProjectRoute({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviewedProjectVersion?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <FinalizationWorkspace id={id} reviewedVersion={query.reviewedProjectVersion} />;
}
