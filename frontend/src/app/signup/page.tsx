import { redirect } from "next/navigation";

/** /signup is a friendly alias for the sign-up tab of the auth page. */
export default function SignupPage() {
  redirect("/login?mode=signup");
}
