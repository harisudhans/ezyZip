import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import WorkspaceDiscussion from "../components/WorkspaceDiscussion.jsx";
import { apiRequest } from "../lib/api.js";

const WorkspaceDetails = () => {
  const { workspaceId } = useParams();
  const [workspace, setWorkspace] = useState(null);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState(null);
  const [tab, setTab] = useState("discussion");
  const [email, setEmail] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest(`/workspaces/${workspaceId}`)
      .then((result) => {
        if (active) {
          setWorkspace(result);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadedWorkspaceId(workspaceId);
      });

    return () => {
      active = false;
    };
  }, [workspaceId]);
  const loading = loadedWorkspaceId !== workspaceId;

  const addMember = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;

    setAddingMember(true);
    setError("");
    setNotice("");
    try {
      const updatedWorkspace = await apiRequest(
        `/workspaces/${workspaceId}/members`,
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim() }),
        }
      );
      setWorkspace(updatedWorkspace);
      setEmail("");
      setNotice("Workspace member added.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setAddingMember(false);
    }
  };

  const currentUser = JSON.parse(sessionStorage.getItem("user") || "null");
  const isOwner = workspace && currentUser?.id === workspace.ownerId;

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <Link to="/workspaces" className="text-sm font-semibold text-[#315477] hover:underline">
        ← All workspaces
      </Link>

      {loading ? (
        <p className="mt-8 text-sm text-[#65758a]">Loading workspace...</p>
      ) : error && !workspace ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      ) : workspace ? (
        <>
          <header className="mt-5 mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-[#65758a]">
                Workspace
              </p>
              <h1 className="text-3xl font-bold text-[#203b5e]">{workspace.name}</h1>
              {workspace.description && (
                <p className="mt-2 text-sm text-[#65758a]">{workspace.description}</p>
              )}
            </div>
            <span className="rounded-full bg-[#e7edf5] px-3 py-1.5 text-sm font-semibold text-[#315477]">
              {workspace.members.length} {workspace.members.length === 1 ? "member" : "members"}
            </span>
          </header>

          <div className="mb-5 flex gap-2 border-b border-[#d8dee8]" role="tablist" aria-label="Workspace sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "discussion"}
              onClick={() => setTab("discussion")}
              className={`border-b-2 px-4 py-3 text-sm font-semibold ${
                tab === "discussion"
                  ? "border-[#203b5e] text-[#203b5e]"
                  : "border-transparent text-[#65758a] hover:text-[#203b5e]"
              }`}
            >
              Discussion
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "members"}
              onClick={() => setTab("members")}
              className={`border-b-2 px-4 py-3 text-sm font-semibold ${
                tab === "members"
                  ? "border-[#203b5e] text-[#203b5e]"
                  : "border-transparent text-[#65758a] hover:text-[#203b5e]"
              }`}
            >
              Members
            </button>
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {notice}
            </p>
          )}

          {tab === "discussion" ? (
            <WorkspaceDiscussion
              key={workspaceId}
              workspace={workspace}
              currentUser={currentUser}
            />
          ) : (
            <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-xl border border-[#d8dee8] bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-[#203b5e]">Workspace members</h2>
                <ul className="divide-y divide-[#edf1f7]">
                  {workspace.members.map((member) => (
                    <li key={member.id} className="flex items-center gap-3 py-3">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e7edf5] text-sm font-bold text-[#315477]">
                        {member.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[#263b58]">{member.name}</span>
                        <span className="block truncate text-xs text-[#8290a5]">{member.email}</span>
                      </span>
                      {member.id === workspace.ownerId && (
                        <span className="ml-auto text-xs font-semibold text-[#65758a]">Owner</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {isOwner && (
                <form onSubmit={addMember} className="h-fit rounded-xl border border-[#d8dee8] bg-[#f7f9fc] p-5">
                  <h2 className="mb-2 text-lg font-semibold text-[#203b5e]">Invite a member</h2>
                  <p className="mb-4 text-sm text-[#65758a]">Add a registered user by email.</p>
                  <label htmlFor="member-email" className="sr-only">Member email</label>
                  <input
                    id="member-email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@company.com"
                    className="mb-3 h-11 w-full rounded-lg border border-[#b7c2d1] bg-white px-3 text-sm focus:border-[#203b5e] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={addingMember}
                    className="w-full rounded-lg bg-[#203b5e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#182f4d] disabled:opacity-60"
                  >
                    {addingMember ? "Adding..." : "Add member"}
                  </button>
                </form>
              )}
            </section>
          )}
        </>
      ) : null}
    </main>
  );
};

export default WorkspaceDetails;
