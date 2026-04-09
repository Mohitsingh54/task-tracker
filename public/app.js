const taskForm = document.querySelector("#task-form");
const titleInput = document.querySelector("#title");
const submitButton = document.querySelector("#submit-button");
const loadingState = document.querySelector("#loading");
const errorState = document.querySelector("#error");
const emptyState = document.querySelector("#empty-state");
const taskList = document.querySelector("#task-list");
const messageElement = document.querySelector("#message");
const taskCountElement = document.querySelector("#task-count");
const filterButtons = document.querySelectorAll(".filter-button");

let tasks = [];
let isSubmitting = false;
let currentFilter = "all";
let editingTaskId = null;

function setMessage(message, isError = false) {
  messageElement.textContent = message;
  messageElement.style.color = isError ? "var(--danger)" : "var(--muted)";
}

function formatDate(isoString) {
  const date = new Date(isoString);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function updateTaskCount() {
  const completedCount = tasks.filter((task) => task.completed).length;
  taskCountElement.textContent = `${tasks.length} total | ${completedCount} completed`;
}

function renderTasks() {
  taskList.innerHTML = "";
  updateTaskCount();

  const visibleTasks = tasks.filter((task) => {
    if (currentFilter === "active") {
      return !task.completed;
    }

    if (currentFilter === "completed") {
      return task.completed;
    }

    return true;
  });

  if (!tasks.length) {
    emptyState.classList.remove("hidden");
    emptyState.textContent = "No tasks yet. Add one to get started.";
    taskList.classList.add("hidden");
    return;
  }

  if (!visibleTasks.length) {
    emptyState.classList.remove("hidden");
    emptyState.textContent = `No ${currentFilter} tasks found.`;
    taskList.classList.add("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  taskList.classList.remove("hidden");

  visibleTasks.forEach((task) => {
    const listItem = document.createElement("li");
    listItem.className = "task-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark ${task.title} as completed`);
    checkbox.addEventListener("change", () =>
      updateTask(task.id, { completed: checkbox.checked })
    );

    const content = document.createElement("div");
    content.className = "task-content";

    if (editingTaskId === task.id) {
      const editForm = document.createElement("form");
      editForm.className = "edit-form";

      const editInput = document.createElement("input");
      editInput.className = "edit-input";
      editInput.type = "text";
      editInput.maxLength = 120;
      editInput.value = task.title;
      editInput.required = true;

      const meta = document.createElement("p");
      meta.className = "task-meta";
      meta.textContent = `Created ${formatDate(task.createdAt)}`;

      const editActions = document.createElement("div");
      editActions.className = "edit-actions";

      const saveButton = document.createElement("button");
      saveButton.type = "submit";
      saveButton.textContent = "Save";

      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.className = "secondary-button";
      cancelButton.textContent = "Cancel";
      cancelButton.addEventListener("click", () => {
        editingTaskId = null;
        renderTasks();
      });

      editForm.addEventListener("submit", (event) => {
        event.preventDefault();
        updateTask(task.id, { title: editInput.value.trim() });
      });

      editActions.append(saveButton, cancelButton);
      editForm.append(editInput, meta, editActions);
      content.append(editForm);
    } else {
      const title = document.createElement("p");
      title.className = `task-title${task.completed ? " completed" : ""}`;
      title.textContent = task.title;

      const meta = document.createElement("p");
      meta.className = "task-meta";
      meta.textContent = `Created ${formatDate(task.createdAt)}`;

      content.append(title, meta);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "secondary-button";
    editButton.textContent = editingTaskId === task.id ? "Editing" : "Edit";
    editButton.disabled = editingTaskId === task.id;
    editButton.addEventListener("click", () => {
      editingTaskId = task.id;
      renderTasks();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    listItem.append(checkbox, content, actions);
    taskList.append(listItem);
  });
}

function setLoadingState(isLoading) {
  loadingState.classList.toggle("hidden", !isLoading);
}

function setErrorState(message) {
  if (!message) {
    errorState.classList.add("hidden");
    errorState.textContent = "";
    return;
  }

  errorState.textContent = message;
  errorState.classList.remove("hidden");
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Request failed.");
  }

  return payload;
}

async function loadTasks() {
  setLoadingState(true);
  setErrorState("");

  try {
    const payload = await request("/api/tasks");
    tasks = payload.data || [];
    renderTasks();
  } catch (error) {
    setErrorState(error.message);
    setMessage("Unable to load tasks right now.", true);
  } finally {
    setLoadingState(false);
  }
}

async function createTask(event) {
  event.preventDefault();

  if (isSubmitting) {
    return;
  }

  const title = titleInput.value.trim();

  if (!title) {
    setMessage("Please enter a task title.", true);
    return;
  }

  isSubmitting = true;
  submitButton.disabled = true;
  setErrorState("");

  try {
    const payload = await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title })
    });

    tasks = [payload.data, ...tasks];
    renderTasks();
    taskForm.reset();
    titleInput.focus();
    setMessage("Task added successfully.");
  } catch (error) {
    setMessage(error.message, true);
  } finally {
    isSubmitting = false;
    submitButton.disabled = false;
  }
}

async function updateTask(taskId, updates) {
  setErrorState("");

  try {
    const payload = await request(`/api/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(updates)
    });

    tasks = tasks.map((task) => (task.id === taskId ? payload.data : task));
    editingTaskId = null;
    renderTasks();

    if ("title" in updates) {
      setMessage("Task title updated successfully.");
      return;
    }

    setMessage(updates.completed ? "Task marked as completed." : "Task marked as active.");
  } catch (error) {
    setErrorState(error.message);
    setMessage("Could not update the task.", true);
    await loadTasks();
  }
}

async function deleteTask(taskId) {
  setErrorState("");

  try {
    await request(`/api/tasks/${taskId}`, {
      method: "DELETE"
    });

    tasks = tasks.filter((task) => task.id !== taskId);
    renderTasks();
    setMessage("Task deleted successfully.");
  } catch (error) {
    setErrorState(error.message);
    setMessage("Could not delete the task.", true);
  }
}

function setFilter(nextFilter) {
  currentFilter = nextFilter;

  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === nextFilter);
  });

  renderTasks();
}

taskForm.addEventListener("submit", createTask);
filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});
loadTasks();
