import { DocumentPage } from "@/components/documents/document-page";

export default async function Page({ params }: PageProps<"/documents/[id]">) {
  const { id } = await params;
  return <DocumentPage key={id} id={id} />;
}
