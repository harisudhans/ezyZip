import "dotenv/config";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { io } from "socket.io-client";

const backendDirectory = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    ".."
);
const accounts = [];
const sockets = [];
let serverProcess;
let apiOrigin;
let serverOutput = "";

const findAvailablePort = () => new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        server.close((error) => error ? reject(error) : resolve(port));
    });
});

const request = async (endpoint, { method = "GET", token, body } = {}) => {
    const response = await fetch(`${apiOrigin}/api${endpoint}`, {
        method,
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
    });

    return {
        status: response.status,
        data: await response.json()
    };
};

const createAccount = async (role) => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const credentials = {
        name: `Discussion ${role} ${suffix}`,
        email: `${role}-${suffix}@example.test`,
        password: "TestPassword!234"
    };

    const registration = await request("/auth/register", {
        method: "POST",
        body: credentials
    });
    assert.equal(registration.status, 201);

    const login = await request("/auth/login", {
        method: "POST",
        body: {
            email: credentials.email,
            password: credentials.password
        }
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);

    const account = {
        ...credentials,
        id: login.data.user.id,
        token: login.data.token
    };
    accounts.push(account);
    return account;
};

const connectSocket = (account) => new Promise((resolve, reject) => {
    const socket = io(apiOrigin, {
        autoConnect: false,
        auth: { token: account.token },
        timeout: 5000
    });
    sockets.push(socket);

    const handleError = (error) => {
        socket.off("connect", handleConnect);
        reject(error);
    };
    const handleConnect = () => {
        socket.off("connect_error", handleError);
        resolve(socket);
    };

    socket.once("connect_error", handleError);
    socket.once("connect", handleConnect);
    socket.connect();
});

const emitWithAck = (socket, eventName, payload) => new Promise((resolve, reject) => {
    const timeout = setTimeout(
        () => reject(new Error(`${eventName} acknowledgement timed out`)),
        5000
    );
    socket.emit(eventName, payload, (response) => {
        clearTimeout(timeout);
        resolve(response);
    });
});

const waitForEvent = (socket, eventName) => new Promise((resolve, reject) => {
    const timeout = setTimeout(
        () => reject(new Error(`${eventName} event timed out`)),
        5000
    );
    socket.once(eventName, (payload) => {
        clearTimeout(timeout);
        resolve(payload);
    });
});

before(async () => {
    const port = await findAvailablePort();
    apiOrigin = `http://127.0.0.1:${port}`;
    serverProcess = spawn(
        process.execPath,
        ["src/server.js"],
        {
            cwd: backendDirectory,
            env: {
                ...process.env,
                PORT: String(port),
                JWT_SECRET: process.env.JWT_SECRET || "workspace-chat-test-secret",
                MONGODB_URI: process.env.WORKSPACE_TEST_MONGODB_URI ||
                    "mongodb://127.0.0.1:27017/Pulseworksai-chat-tests"
            },
            stdio: ["ignore", "pipe", "pipe"]
        }
    );
    serverProcess.stdout.on("data", (chunk) => {
        serverOutput += chunk.toString();
    });
    serverProcess.stderr.on("data", (chunk) => {
        serverOutput += chunk.toString();
    });

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
        if (serverProcess.exitCode !== null) {
            throw new Error(`Test server exited during startup:\n${serverOutput}`);
        }

        try {
            const response = await fetch(`${apiOrigin}/api/health`);
            if (response.ok) return;
        } catch {
            await new Promise((resolve) => setTimeout(resolve, 250));
        }
    }

    throw new Error(`Test server did not start in time:\n${serverOutput}`);
});

after(async () => {
    for (const socket of sockets) {
        socket.disconnect();
    }

    for (const account of accounts) {
        try {
            const workspaces = await request("/workspaces", {
                token: account.token
            });
            for (const workspace of workspaces.data || []) {
                if (workspace.ownerId === account.id) {
                    await request(`/workspaces/${workspace._id}`, {
                        method: "DELETE",
                        token: account.token
                    });
                }
            }
            await request(`/users/${account.id}`, { method: "DELETE" });
        } catch (error) {
            logger.error("Could not clean up discussion test data:", error.message);
        }
    }

    if (serverProcess && serverProcess.exitCode === null) {
        const exited = once(serverProcess, "exit");
        serverProcess.kill();
        await exited;
    }
});

test("workspace discussion enforces membership and persists authorized real-time chat", async () => {
    const unauthorized = await request("/workspaces");
    assert.equal(unauthorized.status, 401);

    const owner = await createAccount("owner");
    const member = await createAccount("member");
    const outsider = await createAccount("outsider");

    const createdWorkspace = await request("/workspaces", {
        method: "POST",
        token: owner.token,
        body: { name: `Discussion ${Date.now()}` }
    });
    assert.equal(createdWorkspace.status, 201);
    const workspaceId = createdWorkspace.data._id;

    const invitedWorkspace = await request(`/workspaces/${workspaceId}/members`, {
        method: "POST",
        token: owner.token,
        body: { email: member.email }
    });
    assert.equal(invitedWorkspace.status, 200);
    assert.equal(invitedWorkspace.data.members.length, 2);

    const memberWorkspace = await request(`/workspaces/${workspaceId}`, {
        token: member.token
    });
    assert.equal(memberWorkspace.status, 200);
    assert.equal(
        (await request(`/workspaces/${workspaceId}/messages`, {
            token: outsider.token
        })).status,
        404
    );

    const ownerSocket = await connectSocket(owner);
    const memberSocket = await connectSocket(member);
    const outsiderSocket = await connectSocket(outsider);
    const ownerJoin = await emitWithAck(
        ownerSocket,
        "workspace:join",
        { workspaceId }
    );
    assert.equal(
        ownerJoin.ok,
        true,
        `${JSON.stringify(ownerJoin)}\n${serverOutput}`
    );

    const onlineUpdate = waitForEvent(ownerSocket, "workspace:onlineMembers");
    assert.equal(
        (await emitWithAck(memberSocket, "workspace:join", { workspaceId })).ok,
        true
    );
    const onlineMembers = await onlineUpdate;
    assert.equal(onlineMembers.members.length, 2);
    assert.ok(onlineMembers.members.some((item) => item.id === member.id));

    const unauthorizedJoin = await emitWithAck(
        outsiderSocket,
        "workspace:join",
        { workspaceId }
    );
    assert.match(unauthorizedJoin.error, /not a member/i);

    const typingUpdate = waitForEvent(ownerSocket, "workspace:typing");
    memberSocket.emit("workspace:typing", { workspaceId, isTyping: true });
    assert.equal((await typingUpdate).name, member.name);

    const incomingMessage = waitForEvent(memberSocket, "workspace:message");
    const sentMessage = await emitWithAck(ownerSocket, "workspace:sendMessage", {
        workspaceId,
        message: "Persistent discussion message"
    });
    assert.equal(sentMessage.ok, true);
    const message = await incomingMessage;
    assert.equal(message.message, "Persistent discussion message");

    const history = await request(`/workspaces/${workspaceId}/messages`, {
        token: member.token
    });
    assert.equal(history.status, 200);
    assert.equal(history.data.length, 1);
    assert.equal(history.data[0]._id, message._id);

    const forbiddenDelete = await request(
        `/workspaces/${workspaceId}/messages/${message._id}`,
        { method: "DELETE", token: member.token }
    );
    assert.equal(forbiddenDelete.status, 403);

    const deletionEvent = waitForEvent(memberSocket, "workspace:messageDeleted");
    const deleted = await request(
        `/workspaces/${workspaceId}/messages/${message._id}`,
        { method: "DELETE", token: owner.token }
    );
    assert.equal(deleted.status, 200);
    assert.equal((await deletionEvent).messageId, message._id);

    const updatedHistory = await request(`/workspaces/${workspaceId}/messages`, {
        token: owner.token
    });
    assert.deepEqual(updatedHistory.data, []);
});
