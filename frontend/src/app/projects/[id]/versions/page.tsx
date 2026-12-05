import { VersionListWorkspace } from '../../../../features/calendar-projects/finalization-workspace';

export const metadata = { title: 'LumiCal | Saved versions', robots: { index: false, follow: false } };
export default async function ProjectVersionsRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VersionListWorkspace id={id} />;
}
