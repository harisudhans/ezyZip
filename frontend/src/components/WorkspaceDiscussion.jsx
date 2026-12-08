import { useEffect, useRef, useState } from "react";
import socket from "../socket.js";
import { apiRequest } from "../lib/api.js";

const mergeMessages = (current, incoming) => {
  const messagesById = new Map(current.map((item) => [item._id, item]));
  for (const message of incoming) {
    messagesById.set(message._id, message);
  }

  return Array.from(messagesById.values()).sort(
    (first, second) =>
      new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime()
  );
};

const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "?";

const formatTime = (date) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(new Date(date));

const WorkspaceDiscussion = ({ workspace, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [onlineMembers, setOnlineMembers] = useState([]);
  const [typingMembers, setTypingMembers] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const endOfMessagesRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    let active = true;
    const workspaceId = workspace._id;
    const token = sessionStorage.getItem("token");

    const handleMessage = (message) => {
      if (message.workspaceId === workspaceId) {
        setMessages((current) => mergeMessages(current, [message]));
      }
    };

    const handleMessageDeleted = ({ workspaceId: eventWorkspaceId, messageId }) => {
      if (eventWorkspaceId === workspaceId) {
        setMessages((current) => current.filter((message) => message._id !== messageId));
      }
    };

    const handleOnlineMembers = (data) => {
      if (data.workspaceId === workspaceId) {
        setOnlineMembers(data.members);
      }
    };

    const handleTyping = (data) => {
      if (data.userId === currentUser?.id) return;
      setTypingMembers((current) => (
        data.isTyping
          ? Array.from(new Set([...current, data.name]))
          : current.filter((name) => name !== data.name)
      ));
    };

    const handleConnectError = (connectionError) => {
      if (active) {
        setConnected(false);
        setError(connectionError.message || "Unable to connect to the discussion.");
      }
    };

    const handleConnect = () => {
      socket.emit("workspace:join", { workspaceId }, async (result) => {
        if (!active) return;
        if (result?.error) {
          setError(result.error);
          setLoading(false);
          return;
        }

        setConnected(true);
        setError("");
        try {
          const history = await apiRequest(`/workspaces/${workspaceId}/messages`);
          if (active) {
            setMessages((current) => mergeMessages(current, history));
          }
        } catch (requestError) {
          if (active) setError(requestError.message);
        } finally {
          if (active) setLoading(false);
        }
      });
    };

    socket.auth = { token };
    socket.on("workspace:message", handleMessage);
    socket.on("workspace:messageDeleted", handleMessageDeleted);
    socket.on("workspace:onlineMembers", handleOnlineMembers);
    socket.on("workspace:typing", handleTyping);
    socket.on("connect_error", handleConnectError);
    socket.on("connect", handleConnect);

    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
    }

    return () => {
      active = false;
      clearTimeout(typingTimerRef.current);
      socket.off("workspace:message", handleMessage);
      socket.off("workspace:messageDeleted", handleMessageDeleted);
      socket.off("workspace:onlineMembers", handleOnlineMembers);
      socket.off("workspace:typing", handleTyping);
      socket.off("connect_error", handleConnectError);
      socket.off("connect", handleConnect);
      if (socket.connected) {
        socket.emit("workspace:typing", { workspaceId, isTyping: false });
        socket.emit("workspace:leave");
        socket.disconnect();
      }
    };
  }, [workspace._id, currentUser?.id]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingMembers]);

  const sendTypingState = (isTyping) => {
    if (!socket.connected || isTypingRef.current === isTyping) return;
    isTypingRef.current = isTyping;
    socket.emit("workspace:typing", {
      workspaceId: workspace._id,
      isTyping,
    });
  };

  const handleDraftChange = (event) => {
    const value = event.target.value;
    setDraft(value);
    sendTypingState(Boolean(value.trim()));
    clearTimeout(typingTimerRef.current);

    if (value.trim()) {
      typingTimerRef.current = setTimeout(() => sendTypingState(false), 1200);
    }
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !connected) return;

    setError("");
    socket.emit("workspace:sendMessage", {
      workspaceId: workspace._id,
      message,
    }, (result) => {
      if (result?.error) {
        setError(result.error);
        return;
      }
      setDraft("");
      clearTimeout(typingTimerRef.current);
      sendTypingState(false);
    });
  };

  const deleteMessage = async (messageId) => {
    setError("");
    try {
      await apiRequest(
        `/workspaces/${workspace._id}/messages/${messageId}`,
        { method: "DELETE" }
      );
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#d8dee8] bg-white shadow-sm" aria-label="Workspace discussion chat">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e9f0] bg-[#f7f9fc] px-5 py-3">
        <div>
          <p className="text-sm font-semibold text-[#263b58]">Group discussion</p>
          <p className="mt-0.5 text-xs text-[#8290a5]">
            {connected ? "Connected" : "Connecting to discussion..."}
          </p>
        </div>
        <div className="flex max-w-full items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-green-500" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#65758a]">
            {onlineMembers.length} online
          </span>
          <div className="flex -space-x-2">
            {onlineMembers.slice(0, 5).map((member) => (
              <span
                key={member.id}
                title={member.name}
                className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#dce5f0] text-[10px] font-bold text-[#315477]"
              >
                {initials(member.name)}
              </span>
            ))}
          </div>
        </div>
      </header>

      {error && (
        <p role="alert" className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="h-[min(58vh,600px)] min-h-[300px] overflow-y-auto bg-[#fbfcfe] px-4 py-5 sm:px-6">
        {loading ? (
          <p className="py-8 text-center text-sm text-[#8290a5]">Loading discussion...</p>
        ) : messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#e7edf5] text-xl text-[#315477]" aria-hidden="true">
                ✦
              </div>
              <p className="font-semibold text-[#263b58]">Start the conversation</p>
              <p className="mt-1 text-sm text-[#8290a5]">Messages are visible to workspace members only.</p>
            </div>
          </div>
        ) : (
          <ol className="space-y-4">
            {messages.map((message) => {
              const isOwnMessage = message.senderId === currentUser?.id;
              return (
                <li
                  key={message._id}
                  className={`flex items-end gap-2 ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  {!isOwnMessage && (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e7edf5] text-[10px] font-bold text-[#315477]">
                      {initials(message.senderName)}
                    </span>
                  )}
                  <article className={`max-w-[min(80%,520px)] rounded-2xl px-4 py-2.5 ${
                    isOwnMessage
                      ? "rounded-br-sm bg-[#203b5e] text-white"
                      : "rounded-bl-sm border border-[#e4e9f0] bg-white text-[#263b58]"
                  }`}>
                    {!isOwnMessage && (
                      <p className="mb-1 text-xs font-bold text-[#315477]">{message.senderName}</p>
                    )}
                    <p className="whitespace-pre-wrap break-words text-sm">{message.message}</p>
                    <div className={`mt-1.5 flex items-center justify-end gap-2 text-[10px] ${
                      isOwnMessage ? "text-white/70" : "text-[#8290a5]"
                    }`}>
                      <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
                      {isOwnMessage && (
                        <button
                          type="button"
                          onClick={() => deleteMessage(message._id)}
                          className="underline decoration-transparent hover:decoration-current"
                          aria-label="Delete your message"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                  {isOwnMessage && (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#203b5e] text-[10px] font-bold text-white">
                      {initials(currentUser?.name)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {typingMembers.length > 0 && (
          <p className="mt-4 px-2 text-xs italic text-[#65758a]" aria-live="polite">
            {typingMembers.join(", ")} {typingMembers.length === 1 ? "is" : "are"} typing...
          </p>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      <form onSubmit={sendMessage} className="flex items-end gap-3 border-t border-[#e4e9f0] bg-white p-3 sm:p-4">
        <label htmlFor="discussion-message" className="sr-only">Write a message</label>
        <textarea
          id="discussion-message"
          value={draft}
          onChange={handleDraftChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}
          placeholder="Write a message..."
          maxLength={2000}
          rows={1}
          disabled={!connected}
          className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-[#b7c2d1] bg-[#fbfcfe] px-4 py-3 text-sm text-[#263b58] placeholder:text-[#9aa6b7] focus:border-[#203b5e] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!connected || !draft.trim()}
          className="h-11 shrink-0 rounded-xl bg-[#203b5e] px-5 text-sm font-bold text-white transition hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
};

export default WorkspaceDiscussion;
