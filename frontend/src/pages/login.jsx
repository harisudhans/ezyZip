
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const API_URL =
  (import.meta.env.VITE_API_URL || "https://ezyzip.onrender.com/api")
    .replace(/\/$/, "");

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (formData) => {
    try {
      const response = await fetch(
        `${API_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      if (!data.token) {
        throw new Error("The server did not return an authentication token.");
      }

      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));
      localStorage.removeItem("user");

      // Navigate back to the requested page, or open Tasks by default.
      const destination = location.state?.from
        ? `${location.state.from.pathname}${location.state.from.search || ""}${location.state.from.hash || ""}`
        : "/tasks";
      navigate(destination, { replace: true });

    } catch (error) {
      setError("root", {
        type: "server",
        message: error.message || "Unable to connect to server.",
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#edf1f7] px-4 py-8 font-sans text-[#242424]">
      <section className="grid w-full max-w-[880px] overflow-hidden rounded-[20px] border border-[#cbd3df] bg-white shadow-[0_24px_60px_rgba(32,59,94,0.14)] max-md:max-w-[480px] md:grid-cols-[0.9fr_1.1fr]" aria-labelledby="login-title">
        <aside className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#203b5e] p-10 text-white md:flex">
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full border-[48px] border-white/5" aria-hidden="true" />
          <div className="relative">
            <div className="mb-14 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-xl font-black text-[#203b5e]">P</span>
              <span className="text-xl font-bold tracking-tight">PulseWorks</span>
            </div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#b9c9dc]">Team workspace</p>
            <h2 className="max-w-[280px] text-[38px] leading-[1.12] font-bold">Keep every project moving.</h2>
            <p className="mt-5 max-w-[280px] text-[15px] leading-7 text-[#dbe4ef]">
              Organize tasks, track progress, and give your team a clear view of what comes next.
            </p>
          </div>
          <p className="relative text-xs text-[#bccae0]">PulseWorks AI workspace</p>
        </aside>

        <div className="flex min-h-[560px] flex-col justify-center px-10 py-12 max-[420px]:px-6">
          <div className="mb-10 md:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#203b5e] text-xl font-black text-white">P</span>
          </div>
          <h1 className="text-[30px] leading-tight font-bold text-[#203b5e]" id="login-title">Welcome back</h1>
          <p className="mt-2 mb-8 text-sm text-[#65758a]">Sign in to continue to your workspace.</p>

          <form className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#31445d]" htmlFor="login-email">
              <span>Email address</span>
              <input
                id="login-email"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                className="h-[50px] w-full rounded-lg border border-[#b7c2d1] bg-white px-4 text-sm font-normal text-[#242424] placeholder:text-[#9aa6b7] focus:border-[#203b5e] focus:ring-3 focus:ring-[#203b5e]/10 focus:outline-none aria-invalid:border-[#b42318]"
                {...register("email")}
              />
              {errors.email && (
                <span className="text-[13px] font-normal text-[#b42318]" id="login-email-error" role="alert">
                  {errors.email.message}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-[#31445d]" htmlFor="login-password">
              <span>Password</span>
              <span className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "login-password-error" : undefined}
                  className="h-[50px] w-full rounded-lg border border-[#b7c2d1] bg-white px-4 pr-20 text-sm font-normal text-[#242424] placeholder:text-[#9aa6b7] focus:border-[#203b5e] focus:ring-3 focus:ring-[#203b5e]/10 focus:outline-none aria-invalid:border-[#b42318]"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded px-1 py-1 text-xs font-bold text-[#506680] hover:text-[#203b5e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
              {errors.password && (
                <span className="text-[13px] font-normal text-[#b42318]" id="login-password-error" role="alert">
                  {errors.password.message}
                </span>
              )}
            </label>

            <button
              className="mt-2 h-[52px] rounded-lg bg-[#203b5e] text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(32,59,94,0.18)] transition hover:bg-[#182f4d] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e] disabled:cursor-not-allowed disabled:opacity-65"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>

            {errors.root && (
              <p className="m-0 rounded-lg border border-[#f0b8b3] bg-[#fff7f6] px-3 py-3 text-[13px] text-[#b42318]" role="alert">
                {errors.root.message}
              </p>
            )}
          </form>

          <p className="mt-8 text-center text-sm text-[#65758a]">
            New to PulseWorks?
            <Link className="ml-1 font-bold text-[#203b5e] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#203b5e]" to="/register">
              Create a workspace
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
