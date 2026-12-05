import { redirect } from "next/navigation";

/** The workspace landing route. /overview is the shell's entry point. */
export default function RootPage() {
  redirect("/overview");
}
