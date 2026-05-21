import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { authService } from "@/services/auth";
import { getErrorMessage } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  tenantSlug: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setFormError(null);
    try {
      const data = await authService.login(
        values.email,
        values.password,
        values.tenantSlug || undefined,
      );
      setSession(data);
      navigate("/", { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to sign in."));
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        {/* Decorative orbs */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-white/5 blur-2xl" />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-lg font-bold backdrop-blur">
            B
          </div>
          <span className="text-lg font-semibold tracking-tight">Bunchly</span>
        </div>
        <div className="relative space-y-5">
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight">
            Bring your people, processes, and payroll together.
          </h1>
          <p className="max-w-md text-base leading-relaxed text-primary-foreground/85">
            One secure source of truth for the full employee lifecycle — from
            recruitment to retirement.
          </p>
        </div>
        <p className="relative text-xs text-primary-foreground/60">
          © {new Date().getFullYear()} Bunchly. All rights reserved.
        </p>
      </div>


      {/* Form panel */}
      <div className="relative flex items-center justify-center bg-background p-6">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold">Welcome back</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to your Bunchly workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••"
              error={errors.password?.message}
              {...register("password")}
            />
            <Input
              label="Organisation (optional)"
              placeholder="Leave blank for your default"
              error={errors.tenantSlug?.message}
              {...register("tenantSlug")}
            />

            {formError && (
              <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
                {formError}
              </p>
            )}

            <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Trouble signing in? Contact your HR administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
