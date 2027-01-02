import AuthForm from "../../../components/auth-form";

export const metadata = { title: "Log In — GarageX" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  return <AuthForm mode="login" expired={(await searchParams).expired === "1"} />;
}
