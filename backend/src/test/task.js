import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import express from "express";
import request from "supertest";

const Task = {
    find: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    findByIdAndDelete: jest.fn()
};
const logger = { error: jest.fn() };

jest.unstable_mockModule("../models/Task.js", () => ({ default: Task }));
jest.unstable_mockModule("../config/logger.js", () => ({ default: logger }));

const { default: taskRouter } = await import("../routes/tasks.js");

const app = express();
app.use(express.json());
app.use(taskRouter);

describe("task routes", () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    test("GET / returns all tasks", async () => {
        const tasks = [{ _id: "task-1", title: "Study JS" }];
        Task.find.mockResolvedValue(tasks);

        const response = await request(app).get("/");

        expect(response.status).toBe(200);
        expect(response.body).toEqual(tasks);
        expect(Task.find).toHaveBeenCalledTimes(1);
    });

    test("GET /:id returns a task", async () => {
        const task = { _id: "task-1", title: "Study JS" };
        Task.findById.mockResolvedValue(task);

        const response = await request(app).get("/task-1");

        expect(response.status).toBe(200);
        expect(response.body).toEqual(task);
        expect(Task.findById).toHaveBeenCalledWith("task-1");
    });

    test("POST / creates a task with default values", async () => {
        const createdTask = { _id: "task-1", title: "Study JS", status: "To do" };
        Task.create.mockResolvedValue(createdTask);

        const response = await request(app)
            .post("/")
            .send({ title: "Study JS", owner: "Alex" });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(createdTask);
        expect(Task.create).toHaveBeenCalledWith({
            title: "Study JS",
            description: "",
            status: "To do",
            owner: "Alex"
        });
    });

    test("POST /wstask creates a public workspace task", async () => {
        const createdTask = { _id: "task-1", title: "Plan sprint" };
        Task.create.mockResolvedValue(createdTask);

        const response = await request(app)
            .post("/wstask")
            .send({ title: "Plan sprint", owner: "Alex" });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(createdTask);
        expect(Task.create).toHaveBeenCalledWith({
            title: "Plan sprint",
            description: "",
            status: "To do",
            owner: "Alex",
            userId: undefined,
            workspaceId: undefined,
            taskvisibility: "public"
        });
    });

    test("DELETE /:id deletes and returns the task", async () => {
        const deletedTask = { _id: "task-1", title: "Study JS" };
        Task.findByIdAndDelete.mockResolvedValue(deletedTask);

        const response = await request(app).delete("/task-1");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            message: "Deleted successfully",
            tasks: deletedTask
        });
        expect(Task.findByIdAndDelete).toHaveBeenCalledWith("task-1");
    });

    test("DELETE /:id returns 404 when the task does not exist", async () => {
        Task.findByIdAndDelete.mockResolvedValue(null);

        const response = await request(app).delete("/missing-task");

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ message: "Task not found" });
    });

    test("GET / returns 400 when tasks cannot be loaded", async () => {
        Task.find.mockRejectedValue(new Error("database unavailable"));

        const response = await request(app).get("/");

        expect(response.status).toBe(400);
        expect(logger.error).toHaveBeenCalledWith(
            "Could not load tasks:",
            expect.any(Error)
        );
    });
});