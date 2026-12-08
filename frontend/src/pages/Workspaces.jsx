import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../lib/api.js";

const Workspaces = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/workspaces")
      .then((result) => {
        if (active) setWorkspaces(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const createWorkspace = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter a workspace name.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const workspace = await apiRequest("/workspaces", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      setWorkspaces((current) => [workspace, ...current]);
      setName("");
      setDescription("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <header className="mb-7">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#65758a]">
          Your team spaces
        </p>
        <h1 className="text-3xl font-bold text-[#203b5e]">Workspaces</h1>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form
        onSubmit={createWorkspace}
        className="mb-8 grid gap-3 rounded-xl border border-[#cbd3df] bg-[#f7f9fc] p-5 sm:grid-cols-[1fr_1.5fr_auto]"
      >
        <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
        <input
          id="workspace-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="New workspace name"
          maxLength={120}
          className="min-w-0 rounded-lg border border-[#b7c2d1] bg-white px-3 py-2 text-sm focus:border-[#203b5e] focus:outline-none"
        />
        <label className="sr-only" htmlFor="workspace-description">Description (optional)</label>
        <input
          id="workspace-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is this workspace for?"
          maxLength={500}
          className="min-w-0 rounded-lg border border-[#b7c2d1] bg-white px-3 py-2 text-sm focus:border-[#203b5e] focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#203b5e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#182f4d] disabled:opacity-60"
        >
          {saving ? "Creating..." : "Create workspace"}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-[#65758a]">Loading workspaces...</p>
      ) : workspaces.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Your workspaces">
          {workspaces.map((workspace) => (
            <Link
              key={workspace._id}
              to={`/workspaces/${workspace._id}`}
              className="group rounded-xl border border-[#cbd3df] bg-white p-5 no-underline transition hover:border-[#203b5e] hover:shadow-md"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7edf5] text-lg font-bold text-[#203b5e]">
                {workspace.name.slice(0, 1).toUpperCase()}
              </div>
              <h2 className="text-lg font-semibold text-[#203b5e] group-hover:underline">
                {workspace.name}
              </h2>
              <p className="mt-2 min-h-10 text-sm text-[#65758a]">
                {workspace.description || "Open the workspace discussion and members."}
              </p>
              <p className="mt-4 text-xs font-medium text-[#8290a5]">
                {workspace.members.length} {workspace.members.length === 1 ? "member" : "members"}
              </p>
            </Link>
          ))}
        </section>
      ) : (
        <p className="rounded-xl border border-dashed border-[#b7c2d1] p-8 text-center text-sm text-[#65758a]">
          No workspaces yet. Create one to start a team discussion.
        </p>
      )}
    </main>
  );
};

export default Workspaces;
