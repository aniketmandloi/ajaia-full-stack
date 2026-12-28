import type { Metadata } from "next";
import { UserPicker } from "@/components/user-picker";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata: Metadata = { title: "Choose a user | Ajaia Docs" };

export default function LoginPage() {
  return (
    <PageTransition>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-5 py-12 sm:px-8">
        <h1 className="font-document text-5xl font-semibold tracking-tight sm:text-7xl">
          Ajaia Docs
        </h1>
        <p className="mt-5 max-w-lg text-lg text-muted">
          Choose who to sign in as. This is a demo, so there are no passwords.
          Switch between users to see how sharing works.
        </p>
        <UserPicker />
      </main>
    </PageTransition>
  );
}
