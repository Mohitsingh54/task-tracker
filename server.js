const http = require("http");
const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, "public");
const tasksFile = process.env.TASKS_FILE || path.join(__dirname, "data", "tasks.json");

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

async function ensureTasksFile() {
  try {
    await fs.access(tasksFile);
  } catch {
    await fs.mkdir(path.dirname(tasksFile), { recursive: true });
    await fs.writeFile(tasksFile, "[]");
  }
}

async function readTasks() {
  await ensureTasksFile();

  try {
    const file = await fs.readFile(tasksFile, "utf8");
    const tasks = JSON.parse(file);
    return Array.isArray(tasks) ? tasks : [];
  } catch {
    return [];
  }
}

async function writeTasks(tasks) {
  await fs.writeFile(tasksFile, JSON.stringify(tasks, null, 2));
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(payload));
}

function sendText(response, statusCode, message) {
  response.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8"
  });
  response.end(message);
}

function getRouteParts(url) {
  return url.split("?")[0].split("/").filter(Boolean);
}

function parseRequestBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(new Error("Payload too large"));
        request.destroy();
      }
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });

    request.on("error", reject);
  });
}

function validateTaskTitle(title) {
  if (typeof title !== "string") {
    return "Title is required and must be a string.";
  }

  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    return "Title cannot be empty.";
  }

  if (trimmedTitle.length > 120) {
    return "Title cannot exceed 120 characters.";
  }

  return null;
}

async function serveStaticFile(request, response) {
  const requestPath = request.url === "/" ? "/index.html" : request.url.split("?")[0];
  const safePath = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    sendText(response, 403, "Forbidden");
    return;
  }

  try {
    const fileContent = await fs.readFile(filePath);
    const extension = path.extname(filePath);

    response.writeHead(200, {
      "Content-Type": contentTypes[extension] || "application/octet-stream"
    });
    response.end(fileContent);
  } catch {
    sendText(response, 404, "Not Found");
  }
}

const server = http.createServer(async (request, response) => {
  const routeParts = getRouteParts(request.url || "/");

  try {
    if (routeParts[0] === "api" && routeParts[1] === "tasks") {
      if (request.method === "GET" && routeParts.length === 2) {
        const tasks = await readTasks();
        sendJson(response, 200, { data: tasks });
        return;
      }

      if (request.method === "POST" && routeParts.length === 2) {
        const body = await parseRequestBody(request);
        const error = validateTaskTitle(body.title);

        if (error) {
          sendJson(response, 400, { error });
          return;
        }

        const tasks = await readTasks();
        const task = {
          id: randomUUID(),
          title: body.title.trim(),
          completed: false,
          createdAt: new Date().toISOString()
        };

        tasks.unshift(task);
        await writeTasks(tasks);
        sendJson(response, 201, { data: task });
        return;
      }

      if (request.method === "PATCH" && routeParts.length === 3) {
        const taskId = routeParts[2];
        const body = await parseRequestBody(request);
        const tasks = await readTasks();
        const taskIndex = tasks.findIndex((task) => task.id === taskId);

        if (taskIndex === -1) {
          sendJson(response, 404, { error: "Task not found." });
          return;
        }

        const updates = {};

        if ("title" in body) {
          const error = validateTaskTitle(body.title);

          if (error) {
            sendJson(response, 400, { error });
            return;
          }

          updates.title = body.title.trim();
        }

        if ("completed" in body) {
          if (typeof body.completed !== "boolean") {
            sendJson(response, 400, { error: "Completed must be a boolean value." });
            return;
          }

          updates.completed = body.completed;
        }

        if (!Object.keys(updates).length) {
          sendJson(response, 400, {
            error: "Provide at least one valid field to update."
          });
          return;
        }

        tasks[taskIndex] = {
          ...tasks[taskIndex],
          ...updates
        };

        await writeTasks(tasks);
        sendJson(response, 200, { data: tasks[taskIndex] });
        return;
      }

      if (request.method === "DELETE" && routeParts.length === 3) {
        const taskId = routeParts[2];
        const tasks = await readTasks();
        const nextTasks = tasks.filter((task) => task.id !== taskId);

        if (nextTasks.length === tasks.length) {
          sendJson(response, 404, { error: "Task not found." });
          return;
        }

        await writeTasks(nextTasks);
        sendJson(response, 200, { message: "Task deleted successfully." });
        return;
      }

      sendJson(response, 405, { error: "Method not allowed for this endpoint." });
      return;
    }

    if (request.method === "GET") {
      await serveStaticFile(request, response);
      return;
    }

    sendJson(response, 404, { error: "Route not found." });
  } catch (error) {
    const statusCode = error.message === "Invalid JSON body" ? 400 : 500;
    const message =
      statusCode === 400 ? error.message : "Something went wrong. Please try again.";

    sendJson(response, statusCode, { error: message });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Task Tracker running on http://localhost:${PORT}`);
  });
}

module.exports = server;
