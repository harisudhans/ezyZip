import { Link } from "react-router";

const App = () => (
  <main className="mx-auto max-w-6xl px-8 py-12 max-sm:px-4">
    <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#65758a]">
      PulseWorks AI
    </p>
    <h1 className="max-w-2xl text-4xl font-bold leading-tight text-[#203b5e]">
      Keep your team and projects moving.
    </h1>
    <p className="mt-4 max-w-xl text-base leading-7 text-[#65758a]">
      Organize tasks, manage team members, and share updates in your workspace discussions.
    </p>
    <div className="mt-8 flex flex-wrap gap-3">
      <Link
        to="/workspaces"
        className="rounded-lg bg-[#203b5e] px-5 py-3 text-sm font-bold text-white no-underline hover:bg-[#182f4d]"
      >
        Open workspaces
      </Link>
      <Link
        to="/tasks"
        className="rounded-lg border border-[#b7c2d1] bg-white px-5 py-3 text-sm font-semibold text-[#203b5e] no-underline hover:bg-[#f7f9fc]"
      >
        View tasks
      </Link>
    </div>
  </main>
);

export default App;
