// AgriConnect - Toast Notification Engine
// Developer: Varsha Patil

(function() {
  let container = null;

  function ensureContainer() {
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none';
      document.body.appendChild(container);
    }
  }

  function show(message, type = 'success', duration = 4000) {
    ensureContainer();

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto p-4 rounded-xl shadow-xl flex items-center gap-3 border text-sm font-medium transform transition-all duration-300 translate-y-4 opacity-0`;

    if (type === 'success') {
      toast.classList.add('bg-emerald-50', 'text-emerald-900', 'border-emerald-200');
      toast.innerHTML = `<svg class="w-5 h-5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg><span>${message}</span>`;
    } else if (type === 'error') {
      toast.classList.add('bg-red-50', 'text-red-900', 'border-red-200');
      toast.innerHTML = `<svg class="w-5 h-5 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg><span>${message}</span>`;
    } else if (type === 'warning') {
      toast.classList.add('bg-amber-50', 'text-amber-900', 'border-amber-200');
      toast.innerHTML = `<svg class="w-5 h-5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg><span>${message}</span>`;
    } else {
      toast.classList.add('bg-blue-50', 'text-blue-900', 'border-blue-200');
      toast.innerHTML = `<svg class="w-5 h-5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg><span>${message}</span>`;
    }

    container.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');
    });

    // Auto dismiss
    setTimeout(() => {
      toast.classList.add('opacity-0', 'scale-95');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  window.toast = {
    success: (msg) => show(msg, 'success'),
    error: (msg) => show(msg, 'error'),
    warning: (msg) => show(msg, 'warning'),
    info: (msg) => show(msg, 'info')
  };

  // Global helper compatible with showToast(msg, type)
  window.showToast = function(message, type = 'info') {
    const t = type === 'danger' ? 'error' : type;
    if (window.toast[t]) {
      window.toast[t](message);
    } else {
      show(message, t);
    }
  };
})();
