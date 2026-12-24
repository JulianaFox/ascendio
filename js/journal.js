function createJournal({el,button,field,dialog,uid,roman}) {
  const shelf = document.querySelector("#personal-journal");
  const editor = document.querySelector(".journal-editor");
  const get = selector => editor.querySelector(selector);
  const bookName = get(".book-name");
  const pageName = get(".page-title");
  const pages = get(".page-list");
  const jump = get(".page-jump");
  const search = get(".page-search");
  const source = get(".page-source");
  const preview = get(".page-preview");
  const live = createLiveMarkdown(get(".page-live"),source,roman);
  const message = get(".book-status");
  const palette = ["#976bdb","#58b3dc","#e582b1"];
  const bookSearch = el("input",null,"notebook-search");
  bookSearch.placeholder = "Find a notebook…";
  bookSearch.ariaLabel = "Find a notebook";
  const cards = el("div",null,"notebook-list");
  let collection = [], nextSequence = 1;
  bookSearch.oninput = filterBooks;
  const top = el("div",null,"plan-row");
  top.append(el("h3","Notebooks"),button("+ New notebook",() => editBook(),"primary"));
  shelf.replaceChildren(top,bookSearch,cards);
  const newPage = () => ({id:uid(),title:"",body:""});
  const page = () => book.pages[index];
  const pageTitle = (p,i) => p.title.trim() || "Page " + (i+1);
  const bookTitle = b => b.title.trim() || "Untitled notebook";
  let book, index, timer, saving, dirty = false, channel;

  function assignColours(books) {
    books.sort((a,b) => b.updated-a.updated);
    for (const [i,b] of books.entries()) b.accent ??= palette[i % palette.length];
    return books;
  }
  function library(books) {
    collection = assignColours(books);
    nextSequence = books.reduce((n,b) => Math.max(n,b.sequence || 0),books.length) + 1;
    filterBooks();
  }
  function filterBooks() {
    const query = bookSearch.value.trim().toLowerCase();
    const visible = collection.filter(b => bookTitle(b).toLowerCase().includes(query));
    cards.replaceChildren();
    if (!visible.length) cards.append(el("p",collection.length ? "No matching notebooks." : "Create a notebook for your first page.","hub-empty"));
    for (const b of visible) {
      const card = el("div",null,"notebook-card");
      card.style.setProperty("--accent",b.accent);
      const open = button("",() => openBook(b),"notebook-open");
      const stamp = new Date(b.updated).toLocaleDateString([], {month:"short",day:"numeric",year:"numeric"});
      open.append(el("strong",bookTitle(b)),el("small",b.pages.length + (b.pages.length === 1 ? " page" : " pages") + " · " + stamp));
      const remove = button("",() => removeBook(b),"notebook-remove");
      const bin = el("img");
      bin.src = "img/trash_icon.svg";
      bin.alt = "";
      remove.ariaLabel = "Delete " + bookTitle(b);
      remove.append(bin);
      const edit = button("",() => editBook(b),"notebook-edit");
      edit.ariaLabel = "Edit " + bookTitle(b);
      card.append(open,edit,remove);
      cards.append(card);
    }
  }

  function refresh() {
    return plannerStore.notebooks().then(library).catch(error => shelf.textContent = error.message);
  }
  function start() {
    refresh();
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel("ascendio-notebooks");
      channel.onmessage = refresh;
    }
    document.querySelector(".personal-trigger").addEventListener("click",refresh);
  }
  async function changeBook(b,remove = false) {
    const books = await plannerStore.notebooks(s => {
      if (s.notebooks.some(item => !item.accent)) assignColours(s.notebooks);
      const pos = s.notebooks.findIndex(item => item.id === b.id);
      if ((s.notebooks[pos]?.revision ?? 0) !== b.revision) {
        throw Error("Changed in another tab. Download your pages before closing.");
      }
      if (remove) s.notebooks.splice(pos,1);
      else {
        const next = {...b,updated:Date.now(),revision:b.revision+1};
        if (pos === -1) s.notebooks.push(next);
        else s.notebooks[pos] = next;
      }
    });
    channel?.postMessage("changed");
    library(books);
    return books.find(item => item.id === b.id);
  }
  function promptAction(title,submit,action) {
    const body = dialog(title,submit,async () => {
      const form = body.closest("form");
      const save = form.querySelector(".primary");
      if (save.disabled) return;
      save.disabled = true;
      try {
        const after = await action();
        form.closest("dialog")?.close();
        after?.();
      } catch (error) {
        form.querySelector("[role=status]").textContent = error.message;
      } finally { save.disabled = false; }
    });
    return body;
  }
  function editBook(existing) {
    const body = promptAction(existing ? "Edit notebook" : "New notebook",existing ? "Save" : "Create",async () => {
      if (!name.value.trim()) throw Error("Enter a notebook name.");
      const base = existing || {id:uid(),revision:0,sequence:nextSequence,pages:[newPage()]};
      const saved = await changeBook({...base,title:name.value.trim(),accent:colour.value});
      if (!existing) return () => {
        bookSearch.value = "";
        filterBooks();
        openBook(saved);
      };
    });
    const name = field(body,"Notebook name","text",existing?.title || "");
    name.maxLength = 120;
    name.required = true;
    const colour = field(body,"Accent colour","color",existing?.accent || palette[(nextSequence-1)%palette.length]);
    const choices = el("div",null,"book-colours");
    for (const [i,hex] of palette.entries()) {
      const swatch = button("",() => { colour.value = hex; update(); });
      swatch.ariaLabel = ["Purple","Blue","Pink"][i];
      swatch.style.backgroundColor = hex;
      choices.append(swatch);
    }
    const sample = el("div",null,"notebook-card book-sample");
    function update() {
      sample.style.setProperty("--accent",colour.value);
      sample.textContent = name.value.trim() || "Untitled notebook";
      Array.from(choices.children).forEach((b,i) => b.ariaPressed = String(colour.value === palette[i]));
    }
    name.oninput = colour.oninput = update;
    body.append(choices,sample);
    update();
    name.focus();
  }
  function removeBook(b) {
    const body = promptAction("Delete notebook?","Delete",async () => { await changeBook(b,true); });
    body.append(el("p","Permanently delete “" + bookTitle(b) + "” and all its pages?"));
  }
  function changed() {
    dirty = true;
    message.textContent = "Saving…";
    clearTimeout(timer);
    timer = setTimeout(save,300);
  }
  function save() {
    clearTimeout(timer);
    if (saving) return saving;
    if (!dirty) return Promise.resolve(true);
    saving = (async () => {
      try {
        while (dirty) {
          dirty = false;
          const saved = await changeBook(structuredClone(book));
          book.revision = saved.revision;
          book.updated = saved.updated;
        }
        message.textContent = "Saved";
        return true;
      } catch (error) {
        dirty = true;
        message.textContent = "Save failed";
        get(".page-count").textContent = error.message;
        return false;
      } finally { saving = null; }
    })();
    return saving;
  }
  async function exit() {
    if (await save() || confirm("Close without saving your latest changes?")) {
      clearTimeout(timer);
      dirty = false;
      editor.close();
    }
  }
  window.addEventListener("beforeunload",event => {
    if (dirty || saving) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  document.addEventListener("visibilitychange",() => { if (document.hidden && dirty) save(); });
  editor.oncancel = e => e.preventDefault();
  get(".book-exit").onclick = exit;
  get(".book-save").onclick = save;
  bookName.oninput = () => { book.title = bookName.value; changed(); };
  pageName.oninput = () => { page().title = pageName.value; indexPages(); changed(); };
  source.oninput = () => {
    page().body = source.value;
    if (search.value) indexPages();
    if (editor.dataset.mode !== "live") live.reset();
    renderText();
    changed();
  };
  function openBook(selected) {
    book = structuredClone(selected);
    bookName.value = book.title;
    message.textContent = "Saved";
    search.value = "";
    editor.classList.remove("show-index");
    editor.dataset.mode = "live";
    turn(0);
    setMode("live");
    editor.showModal();
    if (!page().title) pageName.focus();
    else if (!page().body) live.focus(0);
  }
  function indexPages() {
    const query = search.value.trim().toLowerCase();
    pages.replaceChildren();
    jump.replaceChildren();
    book.pages.forEach((p,i) => {
      const title = pageTitle(p,i);
      jump.add(new Option((i+1) + " / " + book.pages.length + " · " + title,String(i),false,i === index));
      if (query && !(title + "\n" + p.body).toLowerCase().includes(query)) return;
      const link = button("",() => {
        turn(i);
        editor.classList.remove("show-index");
      });
      link.dataset.index = i;
      link.draggable = true;
      link.title = "Drag to reorder · Alt + ↑ / ↓";
      link.append(el("span","⠿","page-grip"));
      link.append(el("span",String(i+1).padStart(2,"0")),el("strong",title));
      if (i === index) link.ariaCurrent = "page";
      pages.append(link);
    });
    if (!pages.childElementCount) pages.append(el("small","No matching pages."));
  }
  function turn(i) {
    if (!book.pages[i]) return;
    index = i;
    pageName.value = page().title;
    source.value = page().body;
    live.reset();
    get(".page-prev").disabled = i === 0;
    get(".page-next").disabled = i === book.pages.length-1;
    indexPages();
    renderText();
    source.scrollTop = preview.scrollTop = 0;
    pages.querySelector('[aria-current="page"]')?.scrollIntoView({block:"nearest"});
  }
  function movePage(from,to) {
    if (from === to || !book.pages[from] || !book.pages[to]) return;
    const active = page();
    const [moved] = book.pages.splice(from,1);
    book.pages.splice(to,0,moved);
    index = book.pages.indexOf(active);
    get(".page-prev").disabled = index === 0;
    get(".page-next").disabled = index === book.pages.length-1;
    indexPages();
    changed();
  }
  let dragging, touch;
  function highlight(target) {
    pages.querySelectorAll(".drop-before,.drop-after").forEach(link => link.classList.remove("drop-before","drop-after"));
    const link = target?.closest(".page-list button");
    if (!link || dragging === Number(link.dataset.index)) return;
    link.classList.add(dragging < Number(link.dataset.index) ? "drop-after" : "drop-before");
    return Number(link.dataset.index);
  }
  function finishDrag(target) {
    const to = highlight(target);
    highlight(null);
    if (to !== undefined) movePage(dragging,to);
    dragging = touch = undefined;
  }
  pages.ondragstart = event => {
    const link = event.target.closest("button");
    if (!link) return;
    dragging = Number(link.dataset.index);
    event.dataTransfer.setData("text/plain",link.textContent);
    event.dataTransfer.effectAllowed = "move";
  };
  pages.ondragover = event => {
    if (dragging === undefined) return;
    event.preventDefault();
    highlight(event.target);
  };
  pages.ondrop = event => {
    event.preventDefault();
    if (dragging !== undefined) finishDrag(event.target);
  };
  pages.ondragend = () => finishDrag(null);
  pages.onpointerdown = event => {
    if (event.pointerType === "mouse" || !event.target.matches(".page-grip")) return;
    event.preventDefault();
    touch = event.pointerId;
    pages.setPointerCapture(touch);
    dragging = Number(event.target.closest("button").dataset.index);
  };
  pages.onpointermove = event => {
    if (event.pointerId !== touch) return;
    const bounds = pages.getBoundingClientRect();
    if (event.clientY < bounds.top+24) pages.scrollTop -= 10;
    if (event.clientY > bounds.bottom-24) pages.scrollTop += 10;
    highlight(document.elementFromPoint(event.clientX,event.clientY));
  };
  pages.onpointerup = event => {
    if (event.pointerId === touch) finishDrag(document.elementFromPoint(event.clientX,event.clientY));
  };
  pages.onpointercancel = event => {
    if (event.pointerId === touch) finishDrag(null);
  };
  pages.onkeydown = event => {
    if (!event.altKey || !["ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const link = event.target.closest("button");
    const target = event.key === "ArrowUp" ? link.previousElementSibling : link.nextElementSibling;
    if (!target) return;
    const to = Number(target.dataset.index);
    movePage(Number(link.dataset.index),to);
    pages.querySelector('[data-index="' + to + '"]')?.focus();
  };
  search.oninput = indexPages;
  jump.onchange = () => turn(Number(jump.value));
  get(".page-prev").onclick = () => turn(index-1);
  get(".page-next").onclick = () => turn(index+1);
  get(".index-toggle").onclick = () => editor.classList.add("show-index");
  get(".index-done").onclick = () => editor.classList.remove("show-index");
  function appendPage(next) {
    editor.classList.remove("show-index");
    book.pages.push(next);
    search.value = "";
    if (editor.dataset.mode === "read") setMode("live");
    turn(book.pages.length-1);
    pageName.focus();
    changed();
  }
  for (const add of editor.querySelectorAll(".page-add")) add.onclick = () => appendPage(newPage());
  const file = get(".page-file");
  get(".page-import").onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    file.value = "";
    if (!selected) return;
    const owner = book;
    try {
      if (!/\.(md|markdown)$/i.test(selected.name)) throw Error("Choose a Markdown file (.md or .markdown).");
      const body = (await selected.text()).replace(/\r\n?/g,"\n");
      if (owner !== book || !editor.open) return;
      appendPage({...newPage(),title:selected.name.replace(/\.[^.]+$/,"").slice(0,160),body});
      await save();
    } catch (error) {
      dialog("Import failed","Close").append(el("p",error.message));
    }
  };
  get(".page-remove").onclick = () => {
    const body = promptAction("Delete page?","Delete",() => {
      book.pages.splice(index,1);
      if (!book.pages.length) book.pages.push(newPage());
      turn(Math.min(index,book.pages.length-1));
      changed();
    });
    body.append(el("p","Permanently delete “" + pageTitle(page(),index) + "”?"));
  };
  get(".page-export").onclick = () => {
    const link = el("a");
    link.href = URL.createObjectURL(new Blob([page().body],{type:"text/markdown;charset=utf-8"}));
    link.download = pageTitle(page(),index).replace(/[\\/:*?"<>|\x00-\x1f]/g,"-") + ".md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  };
  function setMode(mode) {
    editor.dataset.mode = mode;
    if (mode === "live") live.refresh();
    if (mode === "read") renderText();
    for (const b of editor.querySelectorAll("[data-mode]")) b.ariaPressed = String(b.dataset.mode === mode);
  }
  editor.querySelectorAll(".book-modes button").forEach(b => b.onclick = () => setMode(b.dataset.mode));
  function format(mark,block=false) {
    if (editor.dataset.mode === "live") {
      live.format(mark,block);
      return;
    }
    if (editor.dataset.mode === "read") setMode("write");
    let {selectionStart:start,selectionEnd:end} = source;
    if (block) start = source.value.slice(0,start).lastIndexOf("\n")+1;
    const selected = source.value.slice(start,end);
    const replacement = block ? selected.split("\n").map(line => mark+line).join("\n") : mark+selected+mark;
    source.setRangeText(replacement,start,end,"select");
    source.focus();
    if (!block || !selected) source.setSelectionRange(start+mark.length,end+mark.length);
    source.oninput();
  }
  for (const [text,title,mark,block] of [
    ["H","Heading","## ",true],["B","Bold","**"],["I","Italic","*"],["S","Strikethrough","~~"],
    ["•","Bullet list","- ",true],["☑","Checklist","- [ ] ",true],["❝","Quote","> ",true],["<>","Inline code","\x60"]
  ]) {
    const tool = button(text,() => format(mark,block));
    tool.title = tool.ariaLabel = title;
    tool.onmousedown = event => event.preventDefault();
    get(".book-tools").append(tool);
  }
  editor.onkeydown = e => {
    if (e.key === "Escape") return e.preventDefault();
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.code;
    if (key === "KeyS") { e.preventDefault(); save(); }
    if (e.target === source && ["KeyB","KeyI"].includes(key)) {
      e.preventDefault();
      format(key === "KeyB" ? "**" : "*");
    }
  };

  function inline(node,text) {
    const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\x60[^\x60]+\x60)/g;
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      const token = match[0];
      const tag = token.startsWith("**") ? "strong" : token.startsWith("~~") ? "del" : token.startsWith("*") ? "em" : "code";
      const size = tag === "strong" || tag === "del" ? 2 : 1;
      node.append(text.slice(last,match.index),el(tag,token.slice(size,-size)));
      last = match.index+token.length;
    }
    node.append(text.slice(last));
  }
  function renderText() {
    const text = source.value;
    const words = text.replace(/^[-*] \[[ xX]\] /gm,"").match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length || 0;
    get(".page-count").textContent = words + (words === 1 ? " word" : " words");
    if (editor.dataset.mode === "live") live.refresh();
    if (editor.dataset.mode !== "read") return;
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const line of text.split("\n")) {
      const item = live.listItem(line);
      const heading = line.match(/^(#{1,3}) (.*)$/);
      if (item?.check) {
        const label = el("label");
        const box = el("input");
        box.type = "checkbox";
        box.checked = item.check !== " ";
        box.ariaLabel = item.body || "Checklist item";
        const pos = offset+item.prefix.indexOf("[")+1;
        box.onchange = () => {
          source.setRangeText(box.checked ? "x" : " ",pos,pos+1,"preserve");
          source.oninput();
        };
        const content = el("span");
        inline(content,item.body);
        if (!item.bullet) label.append(item.prefix.slice(0,item.prefix.indexOf("[")));
        label.append(box,content);
        fragment.append(label);
      } else {
        const node = el(heading ? "h"+heading[1].length : line.startsWith("> ") ? "blockquote" : "p");
        inline(node,item?.bullet ? item.indent+"• "+item.body : heading ? heading[2] : line.replace(/^> /,""));
        fragment.append(node);
      }
      offset += line.length+1;
    }
    if (!text) fragment.append(el("small","Your formatted page will appear here."));
    preview.replaceChildren(fragment);
  }
  return {start};
}
