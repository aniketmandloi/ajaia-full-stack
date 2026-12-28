import type { Metadata } from "next";
import { UserPicker } from "@/components/user-picker";

export const metadata: Metadata = { title: "Choose a user | Ajaia Docs" };

export default function LoginPage() {
  return (
    <main className="grid flex-1 place-items-center px-5 py-12 sm:px-12">
      <div className="w-full max-w-md bg-page p-8 sm:crop-marks sm:p-12">
        <h1 className="font-document text-3xl font-semibold">Ajaia Docs</h1>
        <p className="mt-3 text-muted">
          Choose who to sign in as. This is a demo, so there are no passwords.
          Switch between users to see how sharing works.
        </p>
        <UserPicker />
      </div>
    </main>
  );
}
