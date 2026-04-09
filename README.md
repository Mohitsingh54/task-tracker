# Task Tracker

Small full-stack task tracker built for an internship technical assignment.

## Features

- View all tasks
- Add a new task
- Mark a task as completed or active
- Edit an existing task title
- Delete a task
- Loading and error states in the UI
- Basic backend validation
- File-based persistence in `data/tasks.json`
- Filter tasks by all, active, or completed status
- Basic API tests using plain Node.js
- Simple Docker setup

## Tech Stack

- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js built-in `http` server
- Storage: local JSON file

## Project Structure

```text
task-manager-assignment/
  data/
    tasks.json
  public/
    app.js
    index.html
    styles.css
  package.json
  README.md
  server.js
```

## Run Locally

1. Open a terminal in `task-manager-assignment`
2. Start the server:

```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000)

## Run Tests

```bash
npm test
```

## Run With Docker

```bash
docker build -t task-tracker .
docker run -p 3000:3000 task-tracker
```

## API Endpoints

- `GET /api/tasks` returns all tasks
- `POST /api/tasks` creates a task with `{ "title": "..." }`
- `PATCH /api/tasks/:id` updates title and/or completion with `{ "title": "...", "completed": true }`
- `DELETE /api/tasks/:id` deletes a task

## Validation

- `title` is required
- `title` must be a non-empty string
- `title` must be 120 characters or fewer
- `completed` must be a boolean for updates

## Assumptions And Trade-Offs

- Kept the stack intentionally small to match the assignment scope and timebox
- Used built-in Node modules to avoid external dependencies
- Added file persistence even though it was optional, since it improves the demo experience after refresh
- Added task filtering, task title editing, basic tests, and Docker support as small bonus features
