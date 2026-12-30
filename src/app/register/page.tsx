"use client";

import { useAuth } from "@/providers/auth-provider";
import { ROLE_PREFIXES } from "@/components/features/dashboard/dashboard-nav";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Button, Container } from "@/components/ui";
import {
  Eye,
  EyeOff,
  Store,
  User,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const BANGLADESH_DISTRICTS = [
  "Bagerhat",
  "Bandarban",
  "Barguna",
  "Barishal",
  "Bhola",
  "Bogura",
  "Brahmanbaria",
  "Chandpur",
  "Chapainawabganj",
  "Chattogram",
  "Chuadanga",
  "Cox's Bazar",
  "Cumilla",
  "Dhaka",
  "Dinajpur",
  "Faridpur",
  "Feni",
  "Gaibandha",
  "Gazipur",
  "Gopalganj",
  "Habiganj",
  "Jamalpur",
  "Jashore",
  "Jhalokathi",
  "Jhenaidah",
  "Joypurhat",
  "Khagrachhari",
  "Khulna",
  "Kishoreganj",
  "Kurigram",
  "Kushtia",
  "Lakshmipur",
  "Lalmonirhat",
  "Madaripur",
  "Magura",
  "Manikganj",
  "Meherpur",
  "Moulvibazar",
  "Munshiganj",
  "Mymensingh",
  "Naogaon",
  "Narail",
  "Narayanganj",
  "Narsingdi",
  "Natore",
  "Netrokona",
  "Nilphamari",
  "Noakhali",
  "Pabna",
  "Panchagarh",
  "Patuakhali",
  "Pirojpur",
  "Rajbari",
  "Rajshahi",
  "Rangamati",
  "Rangpur",
  "Satkhira",
  "Shariatpur",
  "Sherpur",
  "Sirajganj",
  "Sunamganj",
  "Sylhet",
  "Tangail",
  "Thakurgaon",
] as const;

export default function RegisterPage() {
  const { signUp, user, isAuthenticated, isAuthPending } = useAuth();
  const router = useRouter();

  const [role, setRole] = useState<"user" | "operator">("user");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [address, setAddress] = useState("");
  const [farmName, setFarmName] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthPending || !isAuthenticated || !user) return;
    router.replace(ROLE_PREFIXES[user.role]);
  }, [isAuthPending, isAuthenticated, router, user]);

  if (isAuthPending || (isAuthenticated && user)) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-text-main">
        <SiteHeader />
        <main className="flex flex-1 items-center justify-center py-10 px-4">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-label="Redirecting"
          />
        </main>
        <SiteFooter />
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedDistrict = district.trim();
    const trimmedFarmName = farmName.trim();
    const trimmedAddress = address.trim();

    if (
      !trimmedName ||
      !trimmedEmail ||
      !password ||
      !trimmedPhone ||
      !trimmedDistrict
    ) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    if (role === "operator" && !trimmedFarmName) {
      setErrorMessage("Farm name is required for operator registration.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    try {
      setIsLoading(true);
      const result = await signUp({
        name: trimmedName,
        email: trimmedEmail,
        password,
        phone: trimmedPhone,
        district: trimmedDistrict,
        role,
        ...(trimmedAddress ? { address: trimmedAddress } : {}),
        ...(role === "operator" && trimmedFarmName
          ? { farmName: trimmedFarmName }
          : {}),
      });

      if (result.error) {
        setErrorMessage(
          result.error.message ||
            "Registration failed. Please check your details and try again.",
        );
        setIsLoading(false);
        return;
      }

      router.replace(
        role === "operator" ? ROLE_PREFIXES.operator : ROLE_PREFIXES.user,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "An unexpected registration error occurred.",
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-text-main">
      <SiteHeader />

      <main className="flex flex-1 items-center justify-center py-10 px-4 sm:py-14">
        <Container className="max-w-lg w-full">
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-xs">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight text-text-main">
                Create an Account
              </h1>
              <p className="mt-1.5 text-sm text-text-muted">
                Join KrishiHaat as a home buyer or farm operator
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-background p-1.5 border border-border-subtle">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  role === "user"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-text-muted hover:text-text-main"
                }`}
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Buyer Account
              </button>
              <button
                type="button"
                onClick={() => setRole("operator")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  role === "operator"
                    ? "bg-accent text-accent-foreground shadow-xs"
                    : "text-text-muted hover:text-text-main"
                }`}
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                Farm Operator
              </button>
            </div>

            {errorMessage && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive text-sm">
                <AlertCircle
                  className="h-5 w-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    Full Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      role === "operator"
                        ? "Farmer / Operator Name"
                        : "Buyer Name"
                    }
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    Email Address <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {role === "operator" && (
                <div>
                  <label
                    htmlFor="farmName"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    Farm Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="farmName"
                    type="text"
                    required
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g. Green Valley Agro Farm"
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    Phone Number <span className="text-destructive">*</span>
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01700000000"
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="district"
                    className="block text-sm font-medium text-text-main mb-1.5"
                  >
                    District <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="district"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="address"
                  className="block text-sm font-medium text-text-main mb-1.5"
                >
                  Delivery Address / Location
                </label>
                <input
                  id="address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address or area"
                  className="w-full rounded-lg border border-border-subtle bg-background py-2.5 px-3.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-text-main mb-1.5"
                >
                  Password <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-border-subtle bg-background py-2.5 pl-3.5 pr-10 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-text-muted hover:text-text-main"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant={role === "operator" ? "secondary" : "primary"}
                size="lg"
                isLoading={isLoading}
                className="w-full mt-2"
                rightIcon={
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                }
              >
                {role === "operator"
                  ? "Register Farm Operator"
                  : "Register Buyer Account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:underline"
              >
                Login
              </Link>
            </p>

            <div className="mt-6 border-t border-border-subtle pt-6 text-center text-xs text-text-muted">
              {role === "operator"
                ? "Operator accounts require admin verification before publishing batches."
                : "Buyer accounts are verified instantly upon registration."}
            </div>
          </div>
        </Container>
      </main>

      <SiteFooter />
    </div>
  );
}
