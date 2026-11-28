import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";

export default function Recovery() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      description="Password recovery is temporarily unavailable."
      asideTitle="Account recovery"
      asideDescription="You can still sign in with your current password."
      asideItems={[]}
      footer={<Link to="/login">Return to sign in</Link>}
    >
      {null}
    </AuthShell>
  );
}
