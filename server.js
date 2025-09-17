const express = require("express");
const fs = require("fs").promises;
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const tasksFile = path.join(__dirname, "data", "tasks.json");

app.use(cors());
app.use(express.json());

// Helper to read tasks, create file if missing
async function readTasksFile() {
  try {
    const text = await fs.readFile(tasksFile, "utf8");
    return JSON.parse(text);
  } catch (err) {
    if (err.code === "ENOENT") {
      // file/folder missing -> create them
      await fs.mkdir(path.dirname(tasksFile), { recursive: true });
      await fs.writeFile(tasksFile, "[]", "utf8");
      return [];
    }
    // rethrow other errors (e.g. parse error)
    throw err;
  }
}

async function writeTasksFile(tasks) {
  await fs.writeFile(tasksFile, JSON.stringify(tasks, null, 2), "utf8");
}

// Task 1: Create a new task (POST /api/tasks)
app.post("/api/tasks", async (req, res) => {
  try {
    const { title, description = "", priority } = req.body || {};

    // Validation: title and priority required, not blank
    if (!title || String(title).trim() === "") {
      return res.status(400).json({ error: "Title is required" });
    }
    if (!priority || String(priority).trim() === "") {
      return res.status(400).json({ error: "Priority is required" });
    }

    const validPriorities = ["low", "medium", "high", "urgent"];
    if (!validPriorities.includes(String(priority).toLowerCase())) {
      return res.status(400).json({ error: `Priority must be one of: ${validPriorities.join(", ")}` });
    }

    const tasks = await readTasksFile();

    const newTask = {
      taskId: "TASK-" + Date.now(),
      title: String(title).trim(),
      description: String(description),
      priority: String(priority).toLowerCase(),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    tasks.push(newTask);
    await writeTasksFile(tasks);

    // Return the created task so the frontend can update immediately
    res.status(201).json(newTask);
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    res.status(500).json({ error: "Could not save task" });
  }
});

// Task 2: Get all tasks (GET /api/tasks)
app.get("/api/tasks", async (req, res) => {
  try {
    const tasks = await readTasksFile();
    res.json(tasks);
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    res.status(500).json({ error: "Could not read tasks" });
  }
});

// Simple health check
app.get("/", (req, res) => res.send("Kalvium TaskFlow API is running"));

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
