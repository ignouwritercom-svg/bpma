import RegisterClient from "./RegisterClient";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const isMock = process.env.USE_MOCK_DB === "true";
  return <RegisterClient isMock={isMock} />;
}
