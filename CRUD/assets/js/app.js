// app.js — Modular CRUD implementation using localStorage
// - Create / Read / Update / Delete
// - Accessible modal form
// - Visual states: loading, disabled
// - Clean, commented ES6+ code

const STORAGE_KEY = 'crud_contacts_v1';

const Utils = {
  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2,8),
  qs: s => document.querySelector(s),
  qsa: s => Array.from(document.querySelectorAll(s)),
  clone: obj => JSON.parse(JSON.stringify(obj)),
  delay: ms => new Promise(r => setTimeout(r, ms))
};

const Store = {
  read(){
    try{const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): [];}catch(e){console.error(e); return []}
  },
  write(items){ localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
};

const UI = {
  init(){
    this.refs = {
      listBody: Utils.qs('#listBody'),
      emptyState: Utils.qs('#emptyState'),
      modal: Utils.qs('#modal'),
      modalTitle: Utils.qs('#modalTitle'),
      modalClose: Utils.qs('#modalClose'),
      form: Utils.qs('#form'),
      saveBtn: Utils.qs('#saveBtn'),
      cancelBtn: Utils.qs('#cancelBtn'),
      formFeedback: Utils.qs('#formFeedback'),
      btnNew: Utils.qs('#btnNew'),
      search: Utils.qs('#search'),
      btnRefresh: Utils.qs('#btnRefresh'),
      btnClearAll: Utils.qs('#btnClearAll')
    };

    this.bind();
    this.renderList();
  },

  bind(){
    const r = this.refs;
    r.btnNew.addEventListener('click', () => this.openForm());
    r.modalClose.addEventListener('click', () => this.closeForm());
    r.cancelBtn.addEventListener('click', () => this.closeForm());
    r.form.addEventListener('submit', (e) => { e.preventDefault(); this.onSave(e); });
    r.search.addEventListener('input', () => this.renderList());
    r.btnRefresh.addEventListener('click', () => this.renderList());
    r.btnClearAll.addEventListener('click', () => this.clearAll());

    // delegate edit/delete in table
    r.listBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if(!btn) return;
      const id = btn.dataset.id;
      if(btn.dataset.action === 'edit') this.editItem(id);
      if(btn.dataset.action === 'delete') this.deleteItem(id);
    });
  },

  get formData(){
    const f = this.refs.form;
    return { id: f.id.value || '', name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() };
  },

  validate(data){
    if(!data.name || data.name.length < 2) return 'Nome obrigatório (mínimo 2 caracteres).';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return 'Email inválido.';
    return '';
  },

  async onSave(e){
    const data = this.formData;
    const err = this.validate(data);
    if(err){ this.refs.formFeedback.textContent = err; return; }

    // show loading state
    const btn = this.refs.saveBtn; btn.disabled = true; const prev = btn.textContent; btn.textContent = 'Salvando...';

    // real logic: create or update
    const items = Store.read();
    if(!data.id){
      data.id = Utils.uid();
      items.unshift(data);
    } else {
      const idx = items.findIndex(x => x.id === data.id);
      if(idx > -1) items[idx] = data;
    }

    Store.write(items);

    // small delay for UX; logic already executed
    await Utils.delay(220);

    btn.disabled = false; btn.textContent = prev; this.closeForm(); this.renderList();
    this.announce('Contato salvo.');
  },

  renderList(){
    const q = this.refs.search.value.trim().toLowerCase();
    let items = Store.read();
    if(q) items = items.filter(i => i.name.toLowerCase().includes(q) || i.email.toLowerCase().includes(q));
    this.refs.listBody.innerHTML = '';
    if(items.length === 0){ this.refs.emptyState.hidden = false; return; }
    this.refs.emptyState.hidden = true;

    // render rows
    for(const it of items){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <strong>${this.escape(it.name)}</strong>
          <div class="muted">${this.escape(it.email)}</div>
        </td>
        <td>${this.escape(it.email)}</td>
        <td>${this.escape(it.phone || '-')}</td>
        <td class="actions">
          <button class="btn" data-action="edit" data-id="${it.id}" aria-label="Editar ${this.escape(it.name)}">Editar</button>
          <button class="btn" data-action="delete" data-id="${it.id}" aria-label="Excluir ${this.escape(it.name)}">Excluir</button>
        </td>
      `;
      this.refs.listBody.appendChild(tr);
    }
  },

  escape(s){ return String(s || '').replaceAll('<','&lt;').replaceAll('>','&gt;'); },

  openForm(item = null){
    const f = this.refs.form;
    if(item){
      this.refs.modalTitle.textContent = 'Editar contato';
      f.id.value = item.id; f.name.value = item.name; f.email.value = item.email; f.phone.value = item.phone || '';
    } else {
      this.refs.modalTitle.textContent = 'Novo contato';
      f.reset(); f.id.value = '';
    }
    this.refs.formFeedback.textContent = '';
    this.refs.modal.setAttribute('aria-hidden','false');
    // focus management
    setTimeout(()=> f.name.focus(), 120);
  },

  closeForm(){ this.refs.modal.setAttribute('aria-hidden','true'); this.refs.form.reset(); },

  editItem(id){
    const items = Store.read(); const it = items.find(x=>x.id===id); if(!it) return; this.openForm(Utils.clone(it));
  },

  async deleteItem(id){
    if(!confirm('Confirma exclusão deste contato?')) return;
    const items = Store.read(); const idx = items.findIndex(x=>x.id===id); if(idx === -1) return;
    items.splice(idx,1); Store.write(items);
    await Utils.delay(120);
    this.renderList(); this.announce('Contato excluído.');
  },

  clearAll(){ if(!confirm('Remover todos os contatos?')) return; localStorage.removeItem(STORAGE_KEY); this.renderList(); this.announce('Todos os contatos foram removidos.'); },

  announce(msg){ const el = this.refs.listWrap || Utils.qs('#listWrap'); if(el) el.setAttribute('aria-live','polite'); const tmp = Utils.qs('#main'); /* no-op visual for now */ }
};

// bootstrap
document.addEventListener('DOMContentLoaded', () => UI.init());
