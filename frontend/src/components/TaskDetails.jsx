import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router";

const API_URL =
  (import.meta.env.VITE_API_URL || "https://ezyzip.onrender.com/api")
    .replace(/\/$/, "") + "/tasks";

const statusClass = {
  "To do": "bg-[#5d6970]",
  "In progress": "bg-[#2d527c]",
  Done: "bg-[#2f865c]",
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const [request, setRequest] = useState({
    taskId: null,
    task: null,
    error: "",
  });

  useEffect(() => {
    let isCurrentRequest = true;

    axios
      .get(`${API_URL}/${taskId}`)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ taskId, task: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId]);

  const isCurrentTask = request.taskId === taskId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = !isCurrentTask;

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">
      <Link
        to="/tasks"
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#315477] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
      >
        Back to tasks
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">Loading task...</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : task ? (
        <article className="mt-5 rounded-[10px] border-2 border-[#929db0] bg-white p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold text-[#203b5e]">
              {task.title}
            </h1>
            <span
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                statusClass[task.status] ?? "bg-[#5d6970]"
              }`}
            >
              {task.status}
            </span>
          </div>

          <dl className="grid gap-6 border-t border-[#d6dce5] pt-5">
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Description
              </dt>
              <dd className="whitespace-pre-wrap text-sm leading-6 text-[#46566d]">
                {task.description || "No description provided."}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#203b5e]">
                Owner
              </dt>
              <dd className="text-sm text-[#46566d]">
                {task.owner || "Unassigned"}
              </dd>
            </div>
          </dl>
        </article>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">Task not found.</p>
      )}
    </main>
  );
};

export default TaskDetails;
