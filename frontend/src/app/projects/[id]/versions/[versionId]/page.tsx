import { VersionDetailWorkspace } from '../../../../../features/calendar-projects/finalization-workspace';

export const metadata = { title: 'LumiCal | Saved version', robots: { index: false, follow: false } };
export default async function ProjectVersionRoute({ params }: { params: Promise<{ id: string; versionId: string }> }) {
  const { id, versionId } = await params;
  return <VersionDetailWorkspace id={id} versionId={versionId} />;
}
