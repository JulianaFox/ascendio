function createLiveMarkdown(root,source,roman) {
  let text = null, lines = [], starts = [], caret = [0,0], composing = false;
  const undo = [], redo = [];
  function span(value,kind) {
    const node = document.createElement("span");
    node.className = kind;
    node.textContent = value;
    return node;
  }
  function nextNumber(label) {
    if (/^\d+$/.test(label)) return String(BigInt(label)+1n).padStart(label.length,"0");
    const values = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
    const upper = label.toUpperCase();
    let n = 0;
    for (let i=0;i<upper.length;i++) {
      const value = values[upper[i]];
      n += value < values[upper[i+1]] ? -value : value;
    }
    if (roman(n) !== upper) return null;
    return label === upper ? roman(n+1) : roman(n+1).toLowerCase();
  }
  function listItem(value) {
    const match = value.match(/^([ \t]*)(?:(?:([-*+])|(\d{1,16}|[IVXLCDM]{1,16}|[ivxlcdm]{1,16})([.)]))[ \t]+)?(?:\[([ xX])\](?:[ \t]+|$))?/);
    const [prefix,indent,bullet,number,separator,check] = match;
    if (!bullet && !number && !check) return;
    const next = number && nextNumber(number);
    if (number && !next) return;
    const marker = number ? number+separator+" " : bullet ? bullet+" " : "";
    return {
      prefix,indent,check,bullet,
      body:value.slice(prefix.length),
      next:indent+(number ? next+separator+" " : marker)+(check ? "[ ] " : "")
    };
  }
  function paragraph(start,end) {
    const i = starts.findLastIndex(pos => pos <= start);
    const item = listItem(lines[i]);
    if (!item || start < starts[i]+item.prefix.length) return replace(start,end,"\n");
    if (start === end && !item.body.trim()) {
      return replace(starts[i],starts[i]+lines[i].length,"");
    }
    replace(start,end,"\n"+item.next);
  }
  function decorate(value) {
    const line = document.createElement("div");
    line.className = "live-line";
    const item = listItem(value);
    const mark = value.match(/^(#{1,3} |> )/)?.[0];
    if (mark) {
      line.append(span(mark,"md-marker"));
      line.classList.add(mark.startsWith("#") ? "live-h"+(mark.length-1) : "live-quote");
      value = value.slice(mark.length);
    } else if (item) {
      const {prefix,indent,check,bullet} = item;
      const visible = bullet ? indent.length : check ? prefix.indexOf("[") : prefix.length;
      if (visible) line.append(prefix.slice(0,visible));
      if (visible < prefix.length) line.append(span(prefix.slice(visible),"md-marker"));
      if (check) {
        const box = document.createElement("input");
        box.type = "checkbox";
        box.contentEditable = "false";
        box.checked = check !== " ";
        box.dataset.offset = prefix.indexOf("[")+1;
        box.ariaLabel = item.body || "Toggle checklist item";
        line.append(box);
        line.classList.toggle("live-done",box.checked);
      } else if (bullet) line.classList.add("live-bullet");
      value = item.body;
    }
    let last = 0;
    for (const match of value.matchAll(/(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\x60[^\x60]+\x60)/g)) {
      const token = match[0];
      const tag = token.startsWith("**") ? "strong" : token.startsWith("~~") ? "del" : token.startsWith("*") ? "em" : "code";
      const size = tag === "strong" || tag === "del" ? 2 : 1;
      const part = document.createElement(tag);
      part.className = "md-inline";
      part.append(span(token.slice(0,size),"md-marker"),token.slice(size,-size),span(token.slice(-size),"md-marker"));
      if (match.index > last) line.append(value.slice(last,match.index));
      line.append(part);
      last = match.index + token.length;
    }
    if (last < value.length) line.append(value.slice(last));
    if (!line.lastChild || !value) line.append(document.createElement("br"));
    return line;
  }

  function refresh() {
    if (text === source.value) return;
    text = source.value;
    const next = text.split("\n");
    const reuse = lines.length === next.length && root.childElementCount === next.length;
    const fragment = reuse ? null : document.createDocumentFragment();
    let offset = 0;
    for (const [i,value] of next.entries()) {
      starts[i] = offset;
      if (!reuse || lines[i] !== value) {
        const line = decorate(value);
        line.dataset.line = i;
        if (reuse) root.children[i].replaceWith(line);
        else fragment.append(line);
      }
      offset += value.length+1;
    }
    starts.length = next.length;
    lines = next;
    if (fragment) root.replaceChildren(fragment);
  }
  function offset(node,pos) {
    if (node === root) return starts[pos] ?? text.length;
    const line = (node.nodeType === 3 ? node.parentElement : node).closest(".live-line");
    if (!line) return 0;
    // Range.toString includes the hidden Markdown delimiters.
    const range = document.createRange();
    range.setStart(line,0);
    range.setEnd(node,pos);
    return starts[line.dataset.line] + range.toString().length;
  }
  function remember() {
    const selection = document.getSelection();
    if (!selection.rangeCount || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return;
    const range = selection.getRangeAt(0);
    caret = [offset(range.startContainer,range.startOffset),offset(range.endContainer,range.endOffset)];
  }
  function reveal() {
    if (composing) return;
    const focus = document.getSelection().focusNode;
    let line, token;
    if (document.activeElement === root && focus && root.contains(focus)) {
      remember();
      const element = focus.nodeType === 3 ? focus.parentElement : focus;
      line = element.closest(".live-line");
      token = element.closest(".md-inline");
    }
    for (const node of root.querySelectorAll(".md-active")) {
      if (node !== line && node !== token) node.classList.remove("md-active");
    }
    line?.classList.add("md-active");
    token?.classList.add("md-active");
  }
  function locationAt(value) {
    const i = Math.max(0,starts.findLastIndex(n => n <= value));
    const line = root.children[i];
    let left = value-starts[i];
    const walker = document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (left <= node.length) return [node,left];
      left -= node.length;
    }
    return [line,0];
  }
  function focus(start,end=start) {
    root.focus({preventScroll:true});
    const selection = document.getSelection();
    selection.setBaseAndExtent(...locationAt(start),...locationAt(end));
    reveal();
    const range = selection.getRangeAt(0).cloneRange();
    range.collapse(false);
    const rect = range.getClientRects()[0] || root.querySelector(".live-line.md-active")?.getBoundingClientRect();
    if (!rect) return;
    const bounds = root.getBoundingClientRect();
    if (rect.height && rect.bottom > bounds.bottom-8) root.scrollTop += rect.bottom-bounds.bottom+8;
    else if (rect.height && rect.top < bounds.top+8) root.scrollTop -= bounds.top-rect.top+8;
  }
  function apply(next,selection) {
    source.value = next;
    source.oninput();
    focus(...selection);
  }
  function replace(start,end,insert,selection=[start+insert.length]) {
    undo.push({text,caret});
    if (undo.length > 100) undo.shift();
    redo.length = 0;
    apply(text.slice(0,start)+insert+text.slice(end),selection);
  }
  function history(from,to) {
    const last = from.pop();
    if (!last) return;
    to.push({text,caret});
    apply(last.text,last.caret);
  }
  function format(mark,block) {
    remember();
    let [start,end] = caret;
    if (block) start = text.slice(0,start).lastIndexOf("\n")+1;
    const value = text.slice(start,end);
    const next = block ? value.split("\n").map(line => mark+line).join("\n") : mark+value+mark;
    replace(start,end,next,[start+mark.length,block ? start+next.length : end+mark.length]);
  }
  root.onfocus = reveal;
  root.onblur = reveal;
  document.addEventListener("selectionchange",() => {
    if (document.activeElement === root) reveal();
  });
  root.onkeydown = e => {
    if (!e.ctrlKey && !e.metaKey) return;
    if (["KeyB","KeyI","KeyZ","KeyY"].includes(e.code)) {
      e.preventDefault();
      if (e.code === "KeyB" || e.code === "KeyI") format(e.code === "KeyB" ? "**" : "*",false);
      else if (e.shiftKey || e.code === "KeyY") history(redo,undo);
      else history(undo,redo);
    }
  };
  root.onbeforeinput = event => {
    if (event.isComposing || composing || !event.cancelable) return;
    const kind = event.inputType;
    event.preventDefault();
    remember();
    if (kind === "historyUndo") return history(undo,redo);
    if (kind === "historyRedo") return history(redo,undo);
    let [start,end] = caret;
    const range = event.getTargetRanges?.()[0];
    if (range && !range.collapsed) {
      start = offset(range.startContainer,range.startOffset);
      end = offset(range.endContainer,range.endOffset);
    }
    let insert = "";
    if (kind.startsWith("delete")) {
      if (start === end) {
        if (kind.endsWith("Backward")) start -= text.slice(0,start).match(/.$/su)?.[0].length || 0;
        else end += text.slice(end).match(/^./su)?.[0].length || 0;
      }
    } else if (kind === "insertParagraph") return paragraph(start,end);
    else if (kind === "insertLineBreak") insert = "\n";
    else if (kind.startsWith("insert")) insert = event.dataTransfer?.getData("text/plain") ?? event.data ?? "";
    else return;
    replace(start,end,insert.replace(/\r\n?/g,"\n"));
  };
  root.onpaste = e => {
    e.preventDefault();
    remember();
    replace(...caret,e.clipboardData.getData("text/plain").replace(/\r\n?/g,"\n"));
  };
  root.ondrop = event => event.preventDefault();
  root.oncompositionstart = () => composing = true;
  root.oncompositionend = () => { composing = false; root.oninput(); };
  root.oninput = () => {
    if (composing) return;
    const next = Array.from(root.childNodes,n => n.textContent).join("\n");
    if (next === text) return;
    remember();
    replace(0,text.length,next,caret);
  };
  root.onchange = e => {
    if (e.target.type !== "checkbox") return;
    const pos = starts[e.target.parentElement.dataset.line]+Number(e.target.dataset.offset);
    replace(pos,pos+1,e.target.checked ? "x" : " ");
    root.blur();
  };
  function reset() {
    text = null;
    lines = [];
    undo.length = redo.length = 0;
    caret = [0,0];
    root.scrollTop = 0;
  }
  return {reset,refresh,focus,format,listItem};
}
