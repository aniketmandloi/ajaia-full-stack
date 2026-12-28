import { DocumentPage } from "@/components/documents/document-page";
import { PageTransition } from "@/components/ui/page-transition";

export default async function Page({ params }: PageProps<"/documents/[id]">) {
  const { id } = await params;
  return (
    <PageTransition>
      <DocumentPage key={id} id={id} />
    </PageTransition>
  );
}
