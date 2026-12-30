import { useState } from 'react';
import Sidebar from '../components/Sidebar';
import Appbar from '../components/Appbar';

function extractRoleString(role) {
  if (!role) return 'staff';
  if (typeof role === 'object') {
    return role.name || role.title || 'staff';
  }
  return String(role);
}

export default function MainLayout({ children, isDark, onToggleTheme }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    user = null;
  }

  const userRole = extractRoleString(user?.role);

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        overflowX: 'clip',
        background: isDark ? '#122825' : '#f1f8f6',
        color: isDark ? '#e3f3ef' : '#12413c',
        transition: 'background-color .2s ease, color .2s ease',
      }}
    >
      {/* Sidebar ជាប់នឹងអេក្រង់ពេល scroll */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          alignSelf: 'flex-start',
          flexShrink: 0,
        }}
      >
        <Sidebar isOpen={sidebarOpen} userRole={userRole} isDark={isDark} />
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          background: isDark ? '#122825' : '#f1f8f6',
          color: isDark ? '#e3f3ef' : '#12413c',
        }}
      >
        <Appbar
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          user={user}
        />

        <main
          style={{
            flex: 1,
            minWidth: 0,
            padding: '18px 22px',
            background: isDark ? '#122825' : '#f1f8f6',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}