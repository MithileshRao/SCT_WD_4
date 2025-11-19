/* To-Do App
   - Tasks stored in localStorage
   - Add/Edit/Delete/Complete
   - Due date/time, notes supported
   - Filter, sort, search
*/

(() => {
  // DOM
  const taskForm = document.getElementById("taskForm");
  const titleInput = document.getElementById("taskTitle");
  const dateInput = document.getElementById("taskDate");
  const timeInput = document.getElementById("taskTime");
  const noteInput = document.getElementById("taskNote");
  const tasksUL = document.getElementById("tasks");
  const emptyDiv = document.getElementById("empty");
  const filterEl = document.getElementById("filter");
  const sortEl = document.getElementById("sort");
  const searchEl = document.getElementById("search");
  const clearAllBtn = document.getElementById("clearAll");

  const TEMPLATE = document.getElementById("task-template");
  const STORAGE_KEY = "SCT_WD_4_TODOS_V1";

  // State
  let tasks = []; // { id, title, note, due (ISO), createdAt, completed }
  let filter = "all";
  let sortBy = "created";
  let query = "";

  // Helpers
  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
  function load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      tasks = JSON.parse(raw);
    } catch (e) {
      tasks = [];
    }
  }

  function formatDue(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d)) return "";
    // show "YYYY-MM-DD hh:mm" or just date if time not set
    const date = d.toLocaleDateString();
    const time = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${date} ${time}`;
  }

  function createTaskElement(task) {
    const tpl = TEMPLATE.content.cloneNode(true);
    const li = tpl.querySelector("li");
    const checkbox = li.querySelector(".toggle-complete");
    const titleEl = li.querySelector(".task-title");
    const noteEl = li.querySelector(".task-note");
    const dueEl = li.querySelector(".task-due");
    const editBtn = li.querySelector(".edit");
    const deleteBtn = li.querySelector(".delete");

    li.dataset.id = task.id;

    checkbox.checked = !!task.completed;
    titleEl.textContent = task.title;
    noteEl.textContent = task.note || "";
    dueEl.textContent = task.due ? formatDue(task.due) : "";

    if (task.due) {
      dueEl.setAttribute("datetime", task.due);
    } else {
      dueEl.removeAttribute("datetime");
    }

    if (task.completed) li.classList.add("completed");

    // Toggle complete
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      if (task.completed) li.classList.add("completed");
      else li.classList.remove("completed");
      save();
      render();
    });

    // Delete
    deleteBtn.addEventListener("click", () => {
      if (!confirm("Delete this task?")) return;
      tasks = tasks.filter((t) => t.id !== task.id);
      save();
      render();
    });

    // Edit (make title & note editable)
    editBtn.addEventListener("click", () => {
      // toggle editable
      const isEditing = titleEl.isContentEditable;
      if (!isEditing) {
        titleEl.contentEditable = "true";
        noteEl.contentEditable = "true";
        titleEl.focus();
        editBtn.textContent = "✔";
      } else {
        // commit changes
        const newTitle = titleEl.textContent.trim();
        if (!newTitle) {
          alert("Title cannot be empty.");
          titleEl.textContent = task.title;
        } else {
          task.title = newTitle;
          task.note = noteEl.textContent.trim();
          save();
        }
        titleEl.contentEditable = "false";
        noteEl.contentEditable = "false";
        editBtn.textContent = "✎";
        render();
      }
    });

    // Double click title to edit quickly
    titleEl.addEventListener("dblclick", () => {
      titleEl.contentEditable = "true";
      titleEl.focus();
    });

    // keyboard: Enter to finish editing
    titleEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        titleEl.blur();
        editBtn.click();
      }
    });

    return li;
  }

  // Render list using current filter/sort/search
  function render() {
    // apply filter
    let list = tasks.slice();

    if (filter === "active") list = list.filter((t) => !t.completed);
    else if (filter === "completed") list = list.filter((t) => t.completed);

    // search
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.note && t.note.toLowerCase().includes(q))
      );
    }

    // sort
    if (sortBy === "due") {
      list.sort((a, b) => {
        if (!a.due && !b.due) return a.createdAt - b.createdAt;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return new Date(a.due) - new Date(b.due);
      });
    } else {
      list.sort((a, b) => b.createdAt - a.createdAt);
    }

    // clear and repopulate
    tasksUL.innerHTML = "";
    if (list.length === 0) {
      emptyDiv.style.display = "block";
    } else {
      emptyDiv.style.display = "none";
      const frag = document.createDocumentFragment();
      list.forEach((t) => {
        frag.appendChild(createTaskElement(t));
      });
      tasksUL.appendChild(frag);
    }
  }

  // Add new task
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    if (!title) {
      titleInput.focus();
      return;
    }

    // combine date+time if provided
    let due = null;
    if (dateInput.value) {
      const date = dateInput.value; // YYYY-MM-DD
      const time = timeInput.value || "00:00";
      // create ISO
      const iso = new Date(`${date}T${time}`);
      if (!isNaN(iso)) due = iso.toISOString();
    }

    const newTask = {
      id: uid(),
      title,
      note: noteInput.value.trim(),
      due,
      createdAt: Date.now(),
      completed: false,
    };

    tasks.push(newTask);
    save();
    // reset form
    taskForm.reset();
    titleInput.focus();
    render();
  });

  // Controls
  filterEl.addEventListener("change", () => {
    filter = filterEl.value;
    render();
  });
  sortEl.addEventListener("change", () => {
    sortBy = sortEl.value;
    render();
  });
  searchEl.addEventListener("input", (e) => {
    query = e.target.value;
    render();
  });

  clearAllBtn.addEventListener("click", () => {
    if (!confirm("Delete ALL tasks? This action cannot be undone.")) return;
    tasks = [];
    save();
    render();
  });

  // Keyboard shortcuts:
  // Ctrl+N focus new task, / to focus search, Ctrl+S to save (prevent default)
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === "n") {
      e.preventDefault();
      titleInput.focus();
    } else if (e.key === "/") {
      e.preventDefault();
      searchEl.focus();
    } else if (e.ctrlKey && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
      flashMessage("Saved");
    }
  });

  // small transient feedback
  function flashMessage(text) {
    const msg = document.createElement("div");
    msg.textContent = text;
    msg.style.position = "fixed";
    msg.style.right = "16px";
    msg.style.bottom = "16px";
    msg.style.padding = "8px 12px";
    msg.style.borderRadius = "8px";
    msg.style.background = "rgba(0,0,0,0.7)";
    msg.style.color = "white";
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 1100);
  }

  // init
  function init() {
    load();
    render();
  }

  init();
})();
