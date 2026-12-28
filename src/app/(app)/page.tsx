import { DocumentLists } from "@/components/documents/document-lists";
import { PageTransition } from "@/components/ui/page-transition";

export default function HomePage() {
  return (
    <PageTransition>
      <main className="mx-auto w-full max-w-6xl px-5 pt-8 pb-20 sm:px-8">
        <DocumentLists />
      </main>
    </PageTransition>
  );
}
