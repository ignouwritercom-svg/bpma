import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const isMock = process.env.USE_MOCK_DB === "true";
  return <LoginClient isMock={isMock} />;
}
