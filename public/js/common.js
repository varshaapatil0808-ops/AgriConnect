// AgriConnect - Common Application Script (Navbar, Dark Mode, Notifications)
// Developer: Varsha Patil

document.addEventListener('DOMContentLoaded', async () => {
  initDarkMode();
  initMobileMenu();
  checkAuthStatus();
  initNotificationBell();
});

function initDarkMode() {
  const toggleBtn = document.getElementById('dark-mode-toggle');
  const isDark = localStorage.getItem('agriconnect_theme') === 'dark' ||
    (!('agriconnect_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isCurrentlyDark = document.documentElement.classList.contains('dark');
      if (isCurrentlyDark) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('agriconnect_theme', 'light');
      } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('agriconnect_theme', 'dark');
      }
    });
  }
}

function initMobileMenu() {
  const burgerBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (burgerBtn && mobileNav) {
    burgerBtn.addEventListener('click', () => {
      mobileNav.classList.toggle('hidden');
    });
  }
}

async function checkAuthStatus() {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    const portalBtn = document.getElementById('nav-portal-btn');
    if (portalBtn && data.user) {
      portalBtn.innerHTML = `
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>${data.user.roleName.toUpperCase()} DASHBOARD</span>
        </span>
      `;
      portalBtn.href = `/portal/${data.user.roleName}`;
    }
  } catch (e) {
    // Guest mode
  }
}

function initNotificationBell() {
  const bellBtn = document.getElementById('notif-bell-btn');
  const notifDropdown = document.getElementById('notif-dropdown');
  const notifBadge = document.getElementById('notif-badge');

  if (bellBtn && notifDropdown) {
    bellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('hidden');
      if (notifBadge) notifBadge.classList.add('hidden');
    });

    document.addEventListener('click', () => {
      notifDropdown.classList.add('hidden');
    });

    notifDropdown.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }
}

window.common = {
  formatINR: (amount) => '₹' + Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }),
  formatDate: (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
};
