import { TodoItem } from "./TodoItem.js";

export class TodoApp {
  constructor(root) {
    this.root = root;

    this.todos = [];
    this.filter = "all";
    this.input = root.querySelector("#newInput");
    this.addBtn = root.querySelector("#addBtn");
    this.listEl = root.querySelector("#list");
    this.countEl = root.querySelector("#count");
    this.filterBtns = Array.from(root.querySelectorAll(".filter-btn"));
    this.clearCompletedBtn = root.querySelector("#clearCompleted");  
    this.bind();
    this.init();
  }

  
  async init() {
    await this.load();
    this.render();
  }

  
  async load() {
    try {
      const res = await fetch("http://localhost:3000/todos");
      const data = await res.json();
      this.todos = data.map((t) => new TodoItem(t));
    } catch (err) {
      console.error("Load error:", err);
    }
  }

  
  bind() {
    this.addBtn.addEventListener("click", () => this.handleAdd());
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.handleAdd();
    });

    this.listEl.addEventListener("click", (e) => this.handleListClick(e));
    this.listEl.addEventListener("dblclick", (e) => this.handleDblClick(e));
    this.listEl.addEventListener("focusout", (e) => this.finishEdit(e), true);

    this.filterBtns.forEach((b) =>
      b.addEventListener("click", (e) => this.changeFilter(e))
    );

    this.clearCompletedBtn.addEventListener("click", () =>
      this.clearCompleted()
    );
  }

 
  async handleAdd() {
    const text = this.input.value.trim();
    if (!text) return;

    const newTodo = {
      text,
      done: false,
      created: Date.now(),
    };

    const res = await fetch("http://localhost:3000/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTodo),
    });

    const saved = await res.json();
    this.todos.unshift(new TodoItem(saved));

    this.input.value = "";
    this.render();
  }

  
  findById(id) {
    return this.todos.find((t) => String(t.id) === String(id));
  }

  
  async handleListClick(e) {
    const el = e.target;
    const itemEl = el.closest(".item");
    if (!itemEl) return;

    const id = itemEl.dataset.id;
    const t = this.findById(id);

    if (!t) return;

    
    if (el.matches('[data-action="delete"]')) {
      await fetch(`http://localhost:3000/todos/${id}`, {
        method: "DELETE",
      });

      this.todos = this.todos.filter((x) => x.id != id);
      this.render();
      return;
    }
    if (el.matches('[data-action="toggle"]')) {
      await fetch(`http://localhost:3000/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !t.done }),
      });

      t.done = !t.done;
      this.render();
      return;
    }
  }

  
  handleDblClick(e) {
    const itemEl = e.target.closest(".item");
    if (!itemEl) return;

    const id = itemEl.dataset.id;
    const t = this.findById(id);
    if (!t) return;

    const textEl = itemEl.querySelector(".text");

    const input = document.createElement("input");
    input.className = "edit-input";
    input.value = t.text;
    input.dataset.id = id;

    textEl.replaceWith(input);
    input.focus();
    input.select();
  }

  
  async finishEdit(e) {
    const el = e.target;
    if (!el.classList.contains("edit-input")) return;

    const id = el.dataset.id;
    const t = this.findById(id);
    if (!t) return;

    const newText = el.value.trim();
    if (!newText) {
      this.render();
      return;
    }

    await fetch(`http://localhost:3000/todos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: newText }),
    });

    t.text = newText;
    this.render();
  }


  changeFilter(e) {
    const btn = e.currentTarget;
    this.filter = btn.dataset.filter;

    this.filterBtns.forEach((b) =>
      b.classList.toggle("active", b === btn)
    );

    this.render();
  }

 
  async clearCompleted() {
    const completed = this.todos.filter((t) => t.done);

    await Promise.all(
      completed.map((t) =>
        fetch(`http://localhost:3000/todos/${t.id}`, { method: "DELETE" })
      )
    );

    this.todos = this.todos.filter((t) => !t.done);
    this.render();
  }
  render() {
    this.listEl.innerHTML = "";

    const filtered = this.todos.filter((t) => {
      if (this.filter === "active") return !t.done;
      if (this.filter === "completed") return t.done;
      return true;
    });

    for (const t of filtered) {
      const li = document.createElement("li");
      li.className = "item";
      li.dataset.id = t.id;

      li.innerHTML = `
        <input type="checkbox" data-action="toggle" ${
          t.done ? "checked" : ""
        }>
        <div class="text ${t.done ? "completed" : ""}">${t.text}</div>
        <button class="icon-btn" data-action="delete">✕</button>
      `;

      this.listEl.appendChild(li);
    }

    const total = this.todos.length;
    const active = this.todos.filter((t) => !t.done).length;
    this.countEl.textContent = `${active} active / ${total} total`;
  }
}
