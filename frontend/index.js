const BASE_URL = "http://localhost:8000/api/";

const API_BASE = BASE_URL.endsWith("/") ? BASE_URL : `${BASE_URL}/`;
const HEALTH_URL = new URL("/health", API_BASE).toString();

const healthBtn = document.getElementById("health-btn");
const healthStatus = document.getElementById("health-status");
const addForm = document.getElementById("add-form");
const todoIdInput = document.getElementById("todo-id");
const todoTitleInput = document.getElementById("todo-title");
const refreshBtn = document.getElementById("refresh-btn");
const statusEl = document.getElementById("status");
const todoListEl = document.getElementById("todo-list");

let todos = [];

function setStatus(message) {
  statusEl.textContent = message;
}

function normalizeTodos(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    if (Array.isArray(data.todolist)) return data.todolist;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.rows)) return data.rows;
    return Object.entries(data).map(([id, value]) =>
      typeof value === "object" && value !== null ? { id, ...value } : { id, title: String(value) }
    );
  }
  return [];
}

function renderTodos() {
  todoListEl.innerHTML = "";

  if (todos.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No items.";
    todoListEl.appendChild(li);
    return;
  }

  for (const item of todos) {
    const id = item.id ?? "";
    const title = item.title ?? item.name ?? JSON.stringify(item);
    const done = Boolean(item.done);

    const li = document.createElement("li");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = done;
    checkbox.addEventListener("change", () =>
      updateTodo(id, { title, done: checkbox.checked })
    );

    const label = document.createElement("span");
    label.textContent = ` [${id}] ${title} `;

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      const nextTitle = prompt("Edit todo title:", title);
      if (nextTitle === null || !nextTitle.trim()) return;
      updateTodo(id, { title: nextTitle.trim(), done });
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTodo(id));

    li.append(checkbox, label, editBtn, " ", deleteBtn);
    todoListEl.appendChild(li);
  }
}

// GET /health
async function checkHealth() {
  healthStatus.textContent = "Checking...";
  try {
    const res = await fetch(HEALTH_URL, { method: "GET" });
    const body = await res.text();
    healthStatus.textContent = `${res.status} ${res.statusText} - ${body || "OK"}`;
  } catch (err) {
    healthStatus.textContent = `Error: ${err.message}`;
  }
}

// GET /api/todolist
async function getTodoList() {
  setStatus("Loading todolist...");
  try {
    const res = await fetch(`${API_BASE}todolist`, { method: "GET" });
    if (!res.ok) {
      const errText = await res.text();
      setStatus(`GET /api/todolist failed: ${res.status} ${res.statusText} ${errText}`);
      return;
    }
    const data = await res.json();
    todos = normalizeTodos(data);
    renderTodos();
    setStatus(`Loaded ${todos.length} item(s).`);
  } catch (err) {
    console.error("Error while fetching todolist:", err);
    setStatus(`Error while fetching todolist: ${err.message}`);
  }
}

// POST /api/todolist/row/<id>
async function addTodo(id, title) {
  setStatus(`Adding row ${id}...`);
  try {
    const res = await fetch(`${API_BASE}todolist/row/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim(), done: false }),
    });
    if (!res.ok) {
      const errText = await res.text();
      setStatus(`POST /api/todolist/row/${id} failed: ${res.status} ${res.statusText} ${errText}`);
      return;
    }
    setStatus(`Added row ${id}.`);
    await getTodoList();
  } catch (err) {
    console.error("Error while adding todo:", err);
    setStatus(`Error while adding todo: ${err.message}`);
  }
}

// PATCH /api/todolist/row/<id>
async function updateTodo(id, payload) {
  setStatus(`Updating row ${id}...`);
  try {
    const res = await fetch(`${API_BASE}todolist/row/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errText = await res.text();
      setStatus(`PATCH /api/todolist/row/${id} failed: ${res.status} ${res.statusText} ${errText}`);
      return;
    }
    setStatus(`Updated row ${id}.`);
    await getTodoList();
  } catch (err) {
    console.error("Error while updating todo:", err);
    setStatus(`Error while updating todo: ${err.message}`);
  }
}

// DELETE /api/todolist/row/<id>
async function deleteTodo(id) {
  setStatus(`Deleting row ${id}...`);
  try {
    const res = await fetch(`${API_BASE}todolist/row/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const errText = await res.text();
      setStatus(`DELETE /api/todolist/row/${id} failed: ${res.status} ${res.statusText} ${errText}`);
      return;
    }
    setStatus(`Deleted row ${id}.`);
    await getTodoList();
  } catch (err) {
    console.error("Error while deleting todo:", err);
    setStatus(`Error while deleting todo: ${err.message}`);
  }
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = todoTitleInput.value.trim();
  if (!title) return;
  const id = todoIdInput.value.trim() || String(Date.now());
  await addTodo(id, title);
  todoIdInput.value = "";
  todoTitleInput.value = "";
});

refreshBtn.addEventListener("click", getTodoList);
healthBtn.addEventListener("click", checkHealth);

checkHealth();
getTodoList();
