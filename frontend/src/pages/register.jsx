
import { Link, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const API_URL =
  (import.meta.env.VITE_API_URL || "https://ezyzip.onrender.com/api")
    .replace(/\/$/, "");

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const Register = () => {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (formData) => {
    try {
      const response = await fetch(
        `${API_URL}/auth/register`,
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
        throw new Error(data.message || "Registration failed.");
      }

      // Registration successful
      alert("Workspace created successfully!");

      // Redirect to login
      navigate("/login");

    } catch (error) {
      setError("root", {
        type: "server",
        message: error.message || "Unable to connect to server.",
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-4 py-6 font-sans text-[#242424]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#929db0] bg-white px-8 pt-9 pb-[18px] max-[420px]:px-[22px]"
        aria-labelledby="register-title"
      >
        <h1
          className="mb-8 text-center text-[23px] leading-[1.3] font-bold text-[#203b5e]"
          id="register-title"
        >
          PulseWorks AI
        </h1>

        <form
          className="flex flex-col gap-[26px]"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <label className="flex flex-col gap-1 text-sm" htmlFor="register-name">
            <span>Name</span>

            <input
              id="register-name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              className="h-11 w-full rounded-md border-2 border-[#929db0] bg-white px-3 text-sm"
              {...register("name")}
            />

            {errors.name && (
              <span className="text-[13px] text-[#b42318]" role="alert">
                {errors.name.message}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm" htmlFor="register-email">
            <span>Email</span>

            <input
              id="register-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              className="h-11 w-full rounded-md border-2 border-[#929db0] bg-white px-3 text-sm"
              {...register("email")}
            />

            {errors.email && (
              <span className="text-[13px] text-[#b42318]" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm" htmlFor="register-password">
            <span>Password</span>

            <input
              id="register-password"
              type="password"
              placeholder="**********"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              className="h-11 w-full rounded-md border-2 border-[#929db0] bg-white px-3 text-sm"
              {...register("password")}
            />

            {errors.password && (
              <span className="text-[13px] text-[#b42318]" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>

          <button
            className="-mt-px min-h-[52px] rounded-lg bg-[#203b5e] text-[15px] font-bold text-white hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-65"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating workspace..." : "Create workspace"}
          </button>

          {errors.root && (
            <p className="m-0 text-[13px] text-[#b42318]" role="alert">
              {errors.root.message}
            </p>
          )}
        </form>

        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#315477]">
          Already have a workspace?
          <Link
            className="ml-1 text-[#315477] hover:underline"
            to="/login"
          >
            Log in
          </Link>
        </p>
      </section>
    </main>
  );
};

export default Register;
