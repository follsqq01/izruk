/* Keep short Russian words (1–3 letters) with the following word.
   Do not modify form data, option values, or script/style content. */
(() => {
  const selector = 'script,style,textarea,input,select,option,pre,code,svg,canvas,[contenteditable="true"]';
  const shortWord = /(?<![\p{L}\p{M}\p{N}_\u2010\u2011-])([А-Яа-яЁё]{1,3})[ \t]+(?=\S|$)/gu;
  function fixText(node) {
    if (!node.parentElement || node.parentElement.closest(selector)) return;
    const updated = node.data.replace(shortWord, '$1\u00a0');
    if (updated !== node.data) node.data = updated;
  }
  function fix(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      fixText(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(selector)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) fixText(walker.currentNode);
  }
  fix(document.body);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') fixText(record.target);
      else for (const node of record.addedNodes) fix(node);
    }
  }).observe(document.body, {subtree: true, childList: true, characterData: true});
})();
