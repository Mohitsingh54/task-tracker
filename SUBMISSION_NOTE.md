# Submission Note

This solution keeps the scope intentionally small and focused on correctness, readability, and a complete working flow across frontend and backend.

## Assumptions

- A lightweight local storage approach was acceptable, so tasks are persisted in a JSON file instead of a database.
- The task update requirement was implemented for both completion status and task title so the app covers the core spec and one optional bonus cleanly.

## Trade-Offs

- I used built-in Node.js modules instead of a larger framework to keep setup simple and the code easy to review during a short assignment.
- I included small bonus items that improve the submission without changing the overall simplicity: filtering, editing task titles, basic tests, and Docker support.
- I kept the styling intentional but lightweight so the main focus stays on the implementation quality rather than visual complexity.
