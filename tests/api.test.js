const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs/promises");
const path = require("path");

const testPort = 3101;
const testTasksFile = path.join(__dirname, "tasks.test.json");
let server;

test.before(async () => {
  process.env.PORT = String(testPort);
  process.env.TASKS_FILE = testTasksFile;
  await fs.writeFile(testTasksFile, "[]");

  server = require("../server");

  await new Promise((resolve) => {
    server.listen(testPort, resolve);
  });
});

test.after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }

  delete process.env.PORT;
  delete process.env.TASKS_FILE;
  await fs.rm(testTasksFile, { force: true });
});

test("creates, edits, completes, and deletes a task", async () => {
  const createResponse = await fetch(`http://127.0.0.1:${testPort}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title: "Write submission note" })
  });

  assert.equal(createResponse.status, 201);
  const createdPayload = await createResponse.json();
  assert.equal(createdPayload.data.title, "Write submission note");

  const updateTitleResponse = await fetch(
    `http://127.0.0.1:${testPort}/api/tasks/${createdPayload.data.id}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ title: "Update submission note" })
    }
  );

  assert.equal(updateTitleResponse.status, 200);
  const updatedTitlePayload = await updateTitleResponse.json();
  assert.equal(updatedTitlePayload.data.title, "Update submission note");

  const updateStatusResponse = await fetch(
    `http://127.0.0.1:${testPort}/api/tasks/${createdPayload.data.id}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ completed: true })
    }
  );

  assert.equal(updateStatusResponse.status, 200);
  const updatedStatusPayload = await updateStatusResponse.json();
  assert.equal(updatedStatusPayload.data.completed, true);

  const listResponse = await fetch(`http://127.0.0.1:${testPort}/api/tasks`);
  const listPayload = await listResponse.json();
  assert.equal(listPayload.data.length, 1);
  assert.equal(listPayload.data[0].title, "Update submission note");

  const deleteResponse = await fetch(
    `http://127.0.0.1:${testPort}/api/tasks/${createdPayload.data.id}`,
    {
      method: "DELETE"
    }
  );

  assert.equal(deleteResponse.status, 200);
});

test("rejects invalid titles", async () => {
  const response = await fetch(`http://127.0.0.1:${testPort}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title: "   " })
  });

  assert.equal(response.status, 400);
});
